/* Reverts add-reviewer-role. Reviewers go back to `user` and their pending invites are dropped,
 * so the app_role row can be removed. Their reviews and role_change_log stay. */
SET ROLE app_admin;

ALTER POLICY concern_resolution_read ON concern_resolution
  USING ((SELECT app_role_at_least('organizer')));

ALTER POLICY concern_resolution_insert ON concern_resolution
  WITH CHECK (
    (SELECT app_role_at_least('organizer'))
    AND resolved_by = (SELECT app_current_user_id())
  );

ALTER POLICY concern_resolution_update ON concern_resolution
  USING ((SELECT app_role_at_least('organizer')))
  WITH CHECK (
    (SELECT app_role_at_least('organizer'))
    AND resolved_by = (SELECT app_current_user_id())
  );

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

DROP FUNCTION staff_reviewers();

CREATE OR REPLACE FUNCTION app_can_review() RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT app_role_at_least('organizer')
$$;

DELETE FROM role_invite WHERE role = 'reviewer';
UPDATE user_role SET role = 'user' WHERE role = 'reviewer';
DELETE FROM app_role WHERE key = 'reviewer';

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
