SET ROLE app_admin;

ALTER POLICY application_insert ON application
  WITH CHECK (
    user_id = (SELECT app_current_user_id())
    AND status = 'draft'
  );

ALTER POLICY application_update ON application
  USING (
    user_id = (SELECT app_current_user_id())
    AND status = 'draft'
  );

DROP FUNCTION IF EXISTS staff_list_invites();
DROP FUNCTION IF EXISTS claim_role_invite();
DROP FUNCTION IF EXISTS revoke_role_invite(text);
DROP FUNCTION IF EXISTS invite_user_role(text, text);
DROP FUNCTION IF EXISTS app_can_grant(text);
DROP TABLE IF EXISTS role_invite;

DROP FUNCTION IF EXISTS staff_team_log(int);
DROP FUNCTION IF EXISTS staff_get_user(uuid);
/* Both signatures and staff_list_team(): earlier drafts of this migration had them. */
DROP FUNCTION IF EXISTS staff_list_team();
DROP FUNCTION IF EXISTS staff_find_users(text, boolean, int);
DROP FUNCTION IF EXISTS staff_find_users(text, int);

RESET ROLE;

REVOKE SELECT (id, name, email, "createdAt", "emailVerified") ON neon_auth."user" FROM app_admin;
REVOKE USAGE ON SCHEMA neon_auth FROM app_admin;
