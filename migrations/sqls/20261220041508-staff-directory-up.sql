/* Staff directory, role invites, and keeping staff out of the application.
 *
 * Names and emails live in neon_auth."user", which app_public cannot read. app_admin gets
 * SELECT on five columns only, and app_public reaches them solely through the SECURITY
 * DEFINER functions below, each of which checks the caller's rank first.
 *
 * Invites give a role to someone with no account yet. When that person signs up and
 * verifies the address, claim_role_invite() (called by the app's role lookup) grants the
 * role, logs it as changed by the inviter, and deletes the invite. Inviting follows the
 * same rank rule as grant_user_role(): below superadmin, only roles ranked below your own.
 */

/* As neondb_owner, which holds the grant option on neon_auth. */
GRANT USAGE ON SCHEMA neon_auth TO app_admin;
GRANT SELECT (id, name, email, "createdAt", "emailVerified") ON neon_auth."user" TO app_admin;

SET ROLE app_admin;

/* Organizer+: search by name or email (case-insensitive substring), at most 50 rows.
 * Everyone: newest sign-ups first. team_only: organizer and above, highest rank first. */
CREATE FUNCTION staff_find_users(q text, team_only boolean DEFAULT false, lim int DEFAULT 25)
  RETURNS TABLE (user_id uuid, name text, email text, role text, joined_at timestamptz)
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  needle text := lower(btrim(coalesce(q, '')));
  team_rank int := (SELECT rank FROM app_role WHERE key = 'organizer');
BEGIN
  IF NOT app_role_at_least('organizer') THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;

  RETURN QUERY
    SELECT u.id, u.name, u.email, coalesce(r.role, 'user'), u."createdAt"
    FROM neon_auth."user" u
    LEFT JOIN user_role r ON r.user_id = u.id
    LEFT JOIN app_role ar ON ar.key = r.role
    WHERE (needle = ''
           OR position(needle IN lower(u.name)) > 0
           OR position(needle IN lower(u.email)) > 0)
      AND (NOT coalesce(team_only, false) OR coalesce(ar.rank, 0) >= team_rank)
    ORDER BY
      CASE WHEN team_only THEN coalesce(ar.rank, 0) END DESC,
      CASE WHEN team_only THEN u.name END,
      u."createdAt" DESC
    LIMIT greatest(1, least(coalesce(lim, 25), 50));
END
$$;

/* Organizer+: one person by id, or no row if the account does not exist. */
CREATE FUNCTION staff_get_user(target uuid)
  RETURNS TABLE (user_id uuid, name text, email text, role text, joined_at timestamptz)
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
    SELECT u.id, u.name, u.email, coalesce(r.role, 'user'), u."createdAt"
    FROM neon_auth."user" u
    LEFT JOIN user_role r ON r.user_id = u.id
    WHERE u.id = target;
END
$$;

/* Superadmin: role changes into or out of organizer and above, newest first, with names. */
CREATE FUNCTION staff_team_log(lim int DEFAULT 50)
  RETURNS TABLE (
    id bigint, target_name text, target_email text, old_role text, new_role text,
    changed_by_name text, changed_at timestamptz
  )
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  team_rank int := (SELECT rank FROM app_role WHERE key = 'organizer');
BEGIN
  IF NOT app_role_at_least('superadmin') THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;

  RETURN QUERY
    SELECT l.id, t.name, t.email, l.old_role, l.new_role, c.name, l.changed_at
    FROM role_change_log l
    LEFT JOIN app_role o ON o.key = l.old_role
    JOIN app_role n ON n.key = l.new_role
    LEFT JOIN neon_auth."user" t ON t.id = l.target_user
    LEFT JOIN neon_auth."user" c ON c.id = l.changed_by
    WHERE n.rank >= team_rank OR coalesce(o.rank, 0) >= team_rank
    ORDER BY l.changed_at DESC
    LIMIT greatest(1, least(coalesce(lim, 50), 200));
END
$$;

REVOKE ALL ON FUNCTION staff_find_users(text, boolean, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION staff_get_user(uuid)        FROM PUBLIC;
REVOKE ALL ON FUNCTION staff_team_log(int)         FROM PUBLIC;
GRANT EXECUTE ON FUNCTION staff_find_users(text, boolean, int) TO app_public;
GRANT EXECUTE ON FUNCTION staff_get_user(uuid)        TO app_public;
GRANT EXECUTE ON FUNCTION staff_team_log(int)         TO app_public;

/* ---- Role invites ---- */

CREATE TABLE role_invite (
  email      text PRIMARY KEY CHECK (email = lower(btrim(email)) AND email <> ''),
  role       text NOT NULL REFERENCES app_role(key) ON UPDATE CASCADE,
  invited_by uuid NOT NULL,
  invited_at timestamptz NOT NULL DEFAULT now()
);

/* Readable by organizer+; written only through the functions below. */
ALTER TABLE role_invite ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON role_invite FROM app_public;

CREATE POLICY role_invite_read ON role_invite
  FOR SELECT TO app_public
  USING ((SELECT app_role_at_least('organizer')));

/* True when the caller may grant `role_key` (and replace or revoke an invite for it). */
CREATE FUNCTION app_can_grant(role_key text) RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
  SELECT app_role_at_least('organizer')
     AND (app_current_role() = 'superadmin'
          OR (SELECT rank FROM app_role WHERE key = role_key)
             < (SELECT rank FROM app_role WHERE key = app_current_role()));
$$;

/* Organizer+: invite an address, or replace its pending invite. Returns 'has_account' when
 * someone already signed up with it (change their role instead), else 'invited'. */
CREATE FUNCTION invite_user_role(invite_email text, new_role text) RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  address  text := lower(btrim(coalesce(invite_email, '')));
  existing text;
BEGIN
  IF app_current_user_id() IS NULL OR NOT app_role_at_least('organizer') THEN
    RAISE EXCEPTION 'insufficient privileges to invite';
  END IF;

  IF new_role = 'user' OR NOT EXISTS (SELECT 1 FROM app_role WHERE key = new_role) THEN
    RAISE EXCEPTION 'cannot invite as %', new_role;
  END IF;

  SELECT role INTO existing FROM role_invite WHERE email = address;
  IF NOT app_can_grant(new_role) OR (existing IS NOT NULL AND NOT app_can_grant(existing)) THEN
    RAISE EXCEPTION 'insufficient privileges to invite';
  END IF;

  IF EXISTS (SELECT 1 FROM neon_auth."user" WHERE lower(email) = address) THEN
    RETURN 'has_account';
  END IF;

  INSERT INTO role_invite (email, role, invited_by)
  VALUES (address, new_role, app_current_user_id())
  ON CONFLICT (email) DO UPDATE
    SET role = excluded.role, invited_by = excluded.invited_by, invited_at = now();

  RETURN 'invited';
END
$$;

/* Organizer+: withdraw a pending invite. False when there is none. */
CREATE FUNCTION revoke_role_invite(invite_email text) RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  address  text := lower(btrim(coalesce(invite_email, '')));
  existing text;
BEGIN
  SELECT role INTO existing FROM role_invite WHERE email = address;
  IF existing IS NULL THEN
    RETURN false;
  END IF;

  IF NOT app_can_grant(existing) THEN
    RAISE EXCEPTION 'insufficient privileges to revoke invite';
  END IF;

  DELETE FROM role_invite WHERE email = address;
  RETURN true;
END
$$;

/* The caller's own pending invite, applied once their address is verified. Returns the
 * granted role, or NULL when there is nothing to claim. Never touches an existing role. */
CREATE FUNCTION claim_role_invite() RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller uuid := app_current_user_id();
  invite role_invite%ROWTYPE;
BEGIN
  IF caller IS NULL OR EXISTS (SELECT 1 FROM user_role WHERE user_id = caller) THEN
    RETURN NULL;
  END IF;

  SELECT i.* INTO invite
  FROM role_invite i
  JOIN neon_auth."user" u ON lower(u.email) = i.email
  WHERE u.id = caller AND u."emailVerified"
  FOR UPDATE OF i;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  INSERT INTO user_role (user_id, role, granted_by)
  VALUES (caller, invite.role, invite.invited_by);

  INSERT INTO role_change_log (target_user, old_role, new_role, changed_by)
  VALUES (caller, NULL, invite.role, invite.invited_by);

  DELETE FROM role_invite WHERE email = invite.email;
  RETURN invite.role;
END
$$;

/* Organizer+: pending invites with the inviter's name, newest first. */
CREATE FUNCTION staff_list_invites()
  RETURNS TABLE (email text, role text, invited_by_name text, invited_at timestamptz)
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
    SELECT i.email, i.role, u.name, i.invited_at
    FROM role_invite i
    LEFT JOIN neon_auth."user" u ON u.id = i.invited_by
    ORDER BY i.invited_at DESC;
END
$$;

REVOKE ALL ON FUNCTION app_can_grant(text)                 FROM PUBLIC;
REVOKE ALL ON FUNCTION invite_user_role(text, text)        FROM PUBLIC;
REVOKE ALL ON FUNCTION revoke_role_invite(text)            FROM PUBLIC;
REVOKE ALL ON FUNCTION claim_role_invite()                 FROM PUBLIC;
REVOKE ALL ON FUNCTION staff_list_invites()                FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_can_grant(text)              TO app_public;
GRANT EXECUTE ON FUNCTION invite_user_role(text, text)     TO app_public;
GRANT EXECUTE ON FUNCTION revoke_role_invite(text)         TO app_public;
GRANT EXECUTE ON FUNCTION claim_role_invite()              TO app_public;
GRANT EXECUTE ON FUNCTION staff_list_invites()             TO app_public;

/* ---- Staff can't apply ---- */

/* Volunteers and up run CxC, so they can't start or edit an application (canApply() in
 * lib/auth/roles.ts). Organizers still read every application through application_read. */
ALTER POLICY application_insert ON application
  WITH CHECK (
    user_id = (SELECT app_current_user_id())
    AND status = 'draft'
    AND NOT (SELECT app_role_at_least('volunteer'))
  );

ALTER POLICY application_update ON application
  USING (
    user_id = (SELECT app_current_user_id())
    AND status = 'draft'
    AND NOT (SELECT app_role_at_least('volunteer'))
  );

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
