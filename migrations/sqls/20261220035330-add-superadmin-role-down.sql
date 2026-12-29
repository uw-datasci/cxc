/* Reverts add-superadmin-role: restores the organizer-only policies and the
 * original grant_user_role(), and demotes any superadmin to organizer so the
 * app_role row can be removed. role_change_log is left untouched as history. */
SET ROLE app_admin;

CREATE OR REPLACE FUNCTION grant_user_role(target uuid, new_role text) RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller      uuid := app_current_user_id();
  caller_role text := app_current_role();
  previous    text;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'no authenticated session';
  END IF;

  IF caller_role <> 'organizer' THEN
    RAISE EXCEPTION 'insufficient privileges to change roles';
  END IF;

  /* Prevents an organizer from demoting themselves into a lockout, and stops
     any self-escalation path from ever existing. */
  IF target = caller THEN
    RAISE EXCEPTION 'cannot change your own role';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM app_role WHERE key = new_role) THEN
    RAISE EXCEPTION 'unknown role %', new_role;
  END IF;

  SELECT role INTO previous FROM user_role WHERE user_id = target;

  INSERT INTO user_role (user_id, role, granted_by)
  VALUES (target, new_role, caller)
  ON CONFLICT (user_id) DO UPDATE
    SET role = excluded.role, granted_by = excluded.granted_by, granted_at = now();

  INSERT INTO role_change_log (target_user, old_role, new_role, changed_by)
  VALUES (target, previous, new_role, caller);
END
$$;

ALTER POLICY application_read ON application
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_current_role()) = 'organizer'
  );

ALTER POLICY role_change_log_read ON role_change_log
  USING ((SELECT app_current_role()) = 'organizer');

ALTER POLICY user_profile_read ON user_profile
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_current_role()) = 'organizer'
  );

ALTER POLICY user_role_read ON user_role
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_current_role()) = 'organizer'
  );

DROP FUNCTION IF EXISTS app_role_at_least(text);

UPDATE user_role SET role = 'organizer' WHERE role = 'superadmin';
DELETE FROM app_role WHERE key = 'superadmin';

RESET ROLE;
