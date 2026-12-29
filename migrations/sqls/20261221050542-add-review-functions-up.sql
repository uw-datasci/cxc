/*
 * The review flow's reads and writes. app_public has no write privilege on the review tables
 * (see add-review-tables), so everything a reviewer does goes through these functions. Each
 * one checks app_can_review() and acts only as the current user.
 *
 * The rubric's numbers (reviews per application, the gap that triggers a third, the lease
 * length) live in config/review-rubric.ts and are passed in by the service.
 */
SET ROLE app_admin;

/* ---- Internal: not granted to app_public ---- */

CREATE FUNCTION review_require_reviewer() RETURNS uuid
  LANGUAGE plpgsql
  STABLE
  SET search_path = public, pg_temp
AS $$
BEGIN
  IF app_current_user_id() IS NULL OR NOT app_can_review() THEN
    RAISE EXCEPTION 'insufficient privileges to review';
  END IF;
  RETURN app_current_user_id();
END
$$;

/* Every application in review, with how many reviews it needs: `target`, plus one when the
 * reviews it has are `gap` or more apart. Leaves out disqualified applications and
 * applicants who have since joined the staff. */
CREATE FUNCTION review_queue(target int, gap numeric)
  RETURNS TABLE (application_id uuid, review_count int, lease_count int, slots int)
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT
    a.id,
    r.total,
    l.total,
    target + CASE WHEN r.total >= target AND r.spread >= gap THEN 1 ELSE 0 END
  FROM application a
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS total, max(weighted) - min(weighted) AS spread
    FROM review WHERE review.application_id = a.id
  ) r
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS total
    FROM review_assignment held
    WHERE held.application_id = a.id AND held.expires_at > now()
  ) l
  WHERE a.status = 'submitted'
    AND NOT EXISTS (
      SELECT 1 FROM concern_resolution c
      WHERE c.application_id = a.id AND c.outcome = 'disqualified'
    )
    AND NOT EXISTS (
      SELECT 1
      FROM user_role ur
      JOIN app_role ar ON ar.key = ur.role
      WHERE ur.user_id = a.user_id
        AND ar.rank >= (SELECT rank FROM app_role WHERE key = 'volunteer')
    )
$$;

/* The part of the queue `reviewer` may still pick up. */
CREATE FUNCTION review_open_to(reviewer uuid, target int, gap numeric)
  RETURNS TABLE (application_id uuid, load int, is_third boolean)
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT q.application_id, q.review_count + q.lease_count, q.review_count >= target
  FROM review_queue(target, gap) q
  JOIN application a ON a.id = q.application_id
  WHERE q.review_count + q.lease_count < q.slots
    AND a.user_id <> reviewer
    AND NOT EXISTS (
      SELECT 1 FROM review r
      WHERE r.application_id = q.application_id AND r.reviewer_id = reviewer)
    AND NOT EXISTS (
      SELECT 1 FROM review_recusal x
      WHERE x.application_id = q.application_id AND x.reviewer_id = reviewer)
$$;

REVOKE ALL ON FUNCTION review_require_reviewer()          FROM PUBLIC;
REVOKE ALL ON FUNCTION review_queue(int, numeric)         FROM PUBLIC;
REVOKE ALL ON FUNCTION review_open_to(uuid, int, numeric) FROM PUBLIC;

/* ---- Assignment ---- */

/* The application the caller holds, or a new one leased to them. NULL when nothing is left
 * for them. Third reviews come first, then the least reviewed, ties at random. */
CREATE FUNCTION review_claim_next(target int, gap numeric, lease_minutes int) RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
  picked uuid;
BEGIN
  /* A double click must not lease two applications. */
  PERFORM pg_advisory_xact_lock(hashtextextended('review_claim:' || caller::text, 0));

  SELECT application_id INTO picked
  FROM review_assignment
  WHERE reviewer_id = caller AND expires_at > now()
  LIMIT 1;
  IF FOUND THEN
    RETURN picked;
  END IF;

  DELETE FROM review_assignment WHERE reviewer_id = caller;

  FOR attempt IN 1..100 LOOP
    SELECT a.id INTO picked
    FROM application a
    JOIN review_open_to(caller, target, gap) o ON o.application_id = a.id
    ORDER BY o.is_third DESC, o.load, random()
    LIMIT 1
    FOR UPDATE OF a SKIP LOCKED;

    IF NOT FOUND THEN
      IF NOT EXISTS (SELECT 1 FROM review_open_to(caller, target, gap)) THEN
        RETURN NULL;
      END IF;
      /* Everything left is being claimed by someone else right now. */
      PERFORM pg_sleep(0.02);
      CONTINUE;
    END IF;

    /* Another reviewer may have taken the last slot between the search above and the lock,
       so count again now that the row is locked. */
    IF EXISTS (
      SELECT 1 FROM review_open_to(caller, target, gap) o WHERE o.application_id = picked
    ) THEN
      INSERT INTO review_assignment (application_id, reviewer_id, expires_at)
      VALUES (picked, caller, now() + make_interval(mins => lease_minutes));
      RETURN picked;
    END IF;
  END LOOP;

  RETURN NULL;
END
$$;

/* Totals for the review home. `available` and `mine` are the caller's own. */
CREATE FUNCTION review_queue_status(target int, gap numeric)
  RETURNS TABLE (submitted int, complete int, needs_third int, available int, mine int)
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
BEGIN
  RETURN QUERY
    SELECT
      count(*)::int,
      (count(*) FILTER (WHERE q.review_count >= q.slots))::int,
      (count(*) FILTER (WHERE q.review_count >= target AND q.review_count < q.slots))::int,
      (SELECT count(*)::int FROM review_open_to(caller, target, gap)),
      (SELECT count(*)::int FROM review r WHERE r.reviewer_id = caller)
    FROM review_queue(target, gap) q;
END
$$;

/* ---- The blinded application ---- */

/* The columns a reviewer may see, for applications they hold or have reviewed. Organizers
 * also get any application with a Concern, to settle it. user_id and resume_key are for the
 * server only, to sign the resume link. */
CREATE FUNCTION review_applications(application_ids uuid[])
  RETURNS TABLE (
    id uuid, user_id uuid, program text, year_of_study text, skills text[],
    hackathon_experience text[], hackathons_attended text, github text, linkedin text,
    resume_key text, answer_project text, answer_ai_hallucination text, answer_prompt text,
    answer_cxc_name text
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller       uuid := review_require_reviewer();
  is_organizer boolean := app_role_at_least('organizer');
BEGIN
  RETURN QUERY
    SELECT
      a.id, a.user_id, a.program, a.year_of_study, a.skills, a.hackathon_experience,
      a.hackathons_attended, a.github, a.linkedin, a.resume_key, a.answer_project,
      a.answer_ai_hallucination, a.answer_prompt, a.answer_cxc_name
    FROM application a
    WHERE a.id = ANY (application_ids)
      AND a.status = 'submitted'
      AND (
        EXISTS (
          SELECT 1 FROM review_assignment held
          WHERE held.application_id = a.id AND held.reviewer_id = caller)
        OR EXISTS (
          SELECT 1 FROM review r
          WHERE r.application_id = a.id
            AND (r.reviewer_id = caller OR (is_organizer AND r.concern_kind IS NOT NULL)))
      );
END
$$;

/* ---- Writing a review ---- */

/* Keeps the written-answer scores on the lease. False when the caller holds no lease. */
CREATE FUNCTION review_save_draft(input_application uuid, input_scores jsonb) RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
BEGIN
  UPDATE review_assignment SET draft_scores = input_scores
  WHERE application_id = input_application AND reviewer_id = caller;
  RETURN FOUND;
END
$$;

/* Returns 'submitted', 'already_reviewed', or 'lease_lost'. A review sent after its lease ran
 * out is still saved when nobody has taken the slot since. */
CREATE FUNCTION review_submit(
  input_application uuid, input_rubric text, input_scores jsonb, input_weighted numeric,
  input_champion text, input_concern_kind text, input_concern_note text,
  target int, gap numeric
) RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
  held   review_assignment%ROWTYPE;
BEGIN
  /* The same lock review_claim_next() takes, so the slot can't be claimed meanwhile. */
  PERFORM 1 FROM application WHERE id = input_application FOR UPDATE;

  SELECT * INTO held FROM review_assignment
  WHERE application_id = input_application AND reviewer_id = caller;

  IF NOT FOUND THEN
    IF EXISTS (
      SELECT 1 FROM review
      WHERE application_id = input_application AND reviewer_id = caller
    ) THEN
      RETURN 'already_reviewed';
    END IF;
    RETURN 'lease_lost';
  END IF;

  DELETE FROM review_assignment
  WHERE application_id = input_application AND reviewer_id = caller;

  IF held.expires_at <= now() AND NOT EXISTS (
    SELECT 1 FROM review_open_to(caller, target, gap) o
    WHERE o.application_id = input_application
  ) THEN
    RETURN 'lease_lost';
  END IF;

  INSERT INTO review (
    application_id, reviewer_id, rubric_version, scores, weighted, champion_note,
    concern_kind, concern_note, concern_raised_at, opened_at
  ) VALUES (
    input_application, caller, input_rubric, input_scores, input_weighted, input_champion,
    input_concern_kind, input_concern_note,
    CASE WHEN input_concern_kind IS NOT NULL THEN now() END, held.opened_at
  );
  RETURN 'submitted';
END
$$;

/* Changes the caller's own review and logs what it held. An unchanged Concern keeps its
 * time; a new or reworded one counts as raised now, which reopens a cleared application.
 * False when the review isn't the caller's. */
CREATE FUNCTION review_update(
  input_review uuid, input_rubric text, input_scores jsonb, input_weighted numeric,
  input_champion text, input_concern_kind text, input_concern_note text
) RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
  old    review%ROWTYPE;
BEGIN
  SELECT * INTO old FROM review
  WHERE id = input_review AND reviewer_id = caller
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO review_edit (review_id, before)
  VALUES (old.id, to_jsonb(old) - ARRAY['id', 'application_id', 'reviewer_id']);

  UPDATE review SET
    rubric_version    = input_rubric,
    scores            = input_scores,
    weighted          = input_weighted,
    champion_note     = input_champion,
    concern_kind      = input_concern_kind,
    concern_note      = input_concern_note,
    concern_raised_at = CASE
      WHEN input_concern_kind IS NULL THEN NULL
      WHEN input_concern_kind = old.concern_kind AND input_concern_note = old.concern_note
        THEN old.concern_raised_at
      ELSE now()
    END,
    updated_at        = now()
  WHERE id = old.id;
  RETURN true;
END
$$;

/* Gives the application back and never offers it to the caller again. False when they
 * don't hold it. */
CREATE FUNCTION review_recuse(input_application uuid) RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := review_require_reviewer();
BEGIN
  DELETE FROM review_assignment
  WHERE application_id = input_application AND reviewer_id = caller;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO review_recusal (application_id, reviewer_id)
  VALUES (input_application, caller)
  ON CONFLICT DO NOTHING;
  RETURN true;
END
$$;

/* ---- Names for organizers ---- */

CREATE FUNCTION staff_names(user_ids uuid[])
  RETURNS TABLE (user_id uuid, name text, email text)
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT app_role_at_least('organizer') THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;

  RETURN QUERY
    SELECT u.id, u.name, u.email FROM neon_auth."user" u WHERE u.id = ANY (user_ids);
END
$$;

REVOKE ALL ON FUNCTION review_claim_next(int, numeric, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION review_queue_status(int, numeric)    FROM PUBLIC;
REVOKE ALL ON FUNCTION review_applications(uuid[])          FROM PUBLIC;
REVOKE ALL ON FUNCTION review_save_draft(uuid, jsonb)       FROM PUBLIC;
REVOKE ALL ON FUNCTION review_submit(uuid, text, jsonb, numeric, text, text, text, int, numeric)
  FROM PUBLIC;
REVOKE ALL ON FUNCTION review_update(uuid, text, jsonb, numeric, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION review_recuse(uuid)                  FROM PUBLIC;
REVOKE ALL ON FUNCTION staff_names(uuid[])                  FROM PUBLIC;

GRANT EXECUTE ON FUNCTION review_claim_next(int, numeric, int) TO app_public;
GRANT EXECUTE ON FUNCTION review_queue_status(int, numeric)    TO app_public;
GRANT EXECUTE ON FUNCTION review_applications(uuid[])          TO app_public;
GRANT EXECUTE ON FUNCTION review_save_draft(uuid, jsonb)       TO app_public;
GRANT EXECUTE ON FUNCTION review_submit(uuid, text, jsonb, numeric, text, text, text, int, numeric)
  TO app_public;
GRANT EXECUTE ON FUNCTION review_update(uuid, text, jsonb, numeric, text, text, text)
  TO app_public;
GRANT EXECUTE ON FUNCTION review_recuse(uuid)                  TO app_public;
GRANT EXECUTE ON FUNCTION staff_names(uuid[])                  TO app_public;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
