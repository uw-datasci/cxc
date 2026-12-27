/*
 * Adds `reviewer`, for people who review applications but aren't on the CxC team, and leaves
 * settling Concerns to superadmins.
 *
 * It ranks above volunteer, so every "is staff" rule covers reviewers: they can't apply, and
 * an application they sent earlier leaves the review queue. It must not open the volunteers'
 * desk tools, so gate those by role, not with app_role_at_least('volunteer'). Organizers and
 * superadmins rank higher and can still review.
 */
SET ROLE app_admin;

/* ---- The role ---- */

INSERT INTO app_role (key, label, rank) VALUES ('reviewer', 'Reviewer', 25);

/* The app's twin is REVIEWER_MIN_ROLE (lib/auth/roles.ts); change both together. */
CREATE OR REPLACE FUNCTION app_can_review() RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT app_role_at_least('reviewer')
$$;

/* Organizer+: everyone who can review, whether or not they've started. */
CREATE FUNCTION staff_reviewers()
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
    SELECT u.id, u.name, u.email
    FROM user_role ur
    JOIN app_role ar ON ar.key = ur.role
    JOIN neon_auth."user" u ON u.id = ur.user_id
    WHERE ar.rank >= (SELECT r.rank FROM app_role r WHERE r.key = 'reviewer');
END
$$;

REVOKE ALL ON FUNCTION staff_reviewers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION staff_reviewers() TO app_public;

/* ---- Concerns: superadmins only ---- */

/* Organizers still see which applications have an open one, through application_scores(). */

ALTER POLICY concern_resolution_read ON concern_resolution
  USING ((SELECT app_role_at_least('superadmin')));

ALTER POLICY concern_resolution_insert ON concern_resolution
  WITH CHECK (
    (SELECT app_role_at_least('superadmin'))
    AND resolved_by = (SELECT app_current_user_id())
  );

ALTER POLICY concern_resolution_update ON concern_resolution
  USING ((SELECT app_role_at_least('superadmin')))
  WITH CHECK (
    (SELECT app_role_at_least('superadmin'))
    AND resolved_by = (SELECT app_current_user_id())
  );

/* As before, but the extra access to applications with a Concern is for superadmins. */
CREATE OR REPLACE FUNCTION review_applications(application_ids uuid[])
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
  caller        uuid := review_require_reviewer();
  is_superadmin boolean := app_role_at_least('superadmin');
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
            AND (r.reviewer_id = caller OR (is_superadmin AND r.concern_kind IS NOT NULL)))
      );
END
$$;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
