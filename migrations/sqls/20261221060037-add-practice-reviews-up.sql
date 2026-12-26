/*
 * The practice round: every reviewer scores the same made-up applications before they can
 * claim a real one. The applications live in config/practice-applications.ts.
 *
 * Practice has its own table, so it can never count toward an application: the queue, the
 * scores, the ranking and the reviewer stats only read `review`.
 */
SET ROLE app_admin;

CREATE TABLE practice_review (
  round          int  NOT NULL,
  practice_id    text NOT NULL,
  reviewer_id    uuid NOT NULL,
  rubric_version text NOT NULL,
  scores         jsonb NOT NULL CHECK (jsonb_typeof(scores) = 'object'),
  weighted       numeric(4,3) NOT NULL CHECK (weighted BETWEEN 1 AND 5),
  submitted_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (round, reviewer_id, practice_id)
);

ALTER TABLE practice_review ENABLE ROW LEVEL SECURITY;

/* A practice score is final, so there is nothing to update or delete. */
REVOKE UPDATE, DELETE ON practice_review FROM app_public;

CREATE POLICY practice_review_read ON practice_review
  FOR SELECT TO app_public
  USING (
    (SELECT app_role_at_least('organizer'))
    OR (reviewer_id = (SELECT app_current_user_id()) AND (SELECT app_can_review()))
  );

CREATE POLICY practice_review_insert ON practice_review
  FOR INSERT TO app_public
  WITH CHECK (reviewer_id = (SELECT app_current_user_id()) AND (SELECT app_can_review()));

/* Internal: whether `reviewer` has scored every one of `practice_ids`. */
CREATE FUNCTION practice_is_done(reviewer uuid, practice_round int, practice_ids text[])
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM unnest(practice_ids) AS needed(id)
    WHERE NOT EXISTS (
      SELECT 1 FROM practice_review p
      WHERE p.round = practice_round AND p.reviewer_id = reviewer AND p.practice_id = needed.id
    )
  )
$$;

/* The caller's practice scores next to everyone else's average. Empty until the caller has
 * finished, so nobody sees other people's scores before giving their own. */
CREATE FUNCTION practice_comparison(practice_round int, practice_ids text[])
  RETURNS TABLE (practice_id text, mine numeric, others_average numeric, others int)
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
#variable_conflict use_column
DECLARE
  caller uuid := review_require_reviewer();
BEGIN
  IF NOT practice_is_done(caller, practice_round, practice_ids) THEN
    RETURN;
  END IF;

  RETURN QUERY
    SELECT
      p.practice_id,
      max(p.weighted) FILTER (WHERE p.reviewer_id = caller),
      avg(p.weighted) FILTER (WHERE p.reviewer_id <> caller),
      (count(*) FILTER (WHERE p.reviewer_id <> caller))::int
    FROM practice_review p
    WHERE p.round = practice_round AND p.practice_id = ANY (practice_ids)
    GROUP BY p.practice_id;
END
$$;

DROP FUNCTION review_claim_next(int, numeric, int);

/* The application the caller holds, or a new one leased to them. NULL when nothing is left
 * for them. Third reviews come first, then the least reviewed, ties at random.
 *
 * Nobody gets a new one until they've scored every one of `practice_ids` in `practice_round`;
 * until then it returns NULL with `practice_needed`. Pass an empty list to skip that. */
CREATE FUNCTION review_claim_next(
  target int, gap numeric, lease_minutes int, practice_round int, practice_ids text[]
)
  RETURNS TABLE (application_id uuid, practice_needed boolean)
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
#variable_conflict use_column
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
    RETURN QUERY SELECT picked, false;
    RETURN;
  END IF;

  IF NOT practice_is_done(caller, practice_round, practice_ids) THEN
    RETURN QUERY SELECT NULL::uuid, true;
    RETURN;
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
        RETURN QUERY SELECT NULL::uuid, false;
        RETURN;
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
      RETURN QUERY SELECT picked, false;
      RETURN;
    END IF;
  END LOOP;

  RETURN QUERY SELECT NULL::uuid, false;
END
$$;

REVOKE ALL ON FUNCTION practice_is_done(uuid, int, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION practice_comparison(int, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION review_claim_next(int, numeric, int, int, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_comparison(int, text[]) TO app_public;
GRANT EXECUTE ON FUNCTION review_claim_next(int, numeric, int, int, text[]) TO app_public;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
