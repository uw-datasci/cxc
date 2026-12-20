/* Adds `superadmin`, a role ranked above `organizer`.
 *
 * Two things change:
 *
 * 1. Every "organizer can see this" check becomes "organizer or above", through
 *    app_role_at_least(), which compares app_role.rank. A superadmin therefore
 *    passes every RLS check an organizer does, and any role added later with a
 *    higher rank inherits them too.
 *
 * 2. grant_user_role() now uses rank. An organizer can only grant roles ranked
 *    below their own, to users ranked below their own, so they can manage
 *    hackers and volunteers but can no longer make or remove organizers. A
 *    superadmin can grant any role, including superadmin. Nobody can change their
 *    own role, as before.
 *
 * Bootstrap the first superadmin outside the request path, as neondb_owner:
 *   INSERT INTO user_role (user_id, role) VALUES ('<uuid>', 'superadmin')
 *   ON CONFLICT (user_id) DO UPDATE SET role = excluded.role, granted_at = now();
 *
 * The functions and tables are owned by app_admin; neondb_owner's membership is
 * INHERIT FALSE, so assume the role explicitly, as the other migrations do.
 */
SET ROLE app_admin;

INSERT INTO app_role (key, label, rank) VALUES ('superadmin', 'Superadmin', 40);

/* True when the current request's role ranks at or above `min_role`. An unknown
 * `min_role` compares against NULL and yields false: fail closed. Not SECURITY
 * DEFINER: app_public can already read app_role and call app_current_role(). */
CREATE FUNCTION app_role_at_least(min_role text) RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path = public, pg_temp
AS $$
  SELECT coalesce(
    (SELECT r.rank FROM app_role r WHERE r.key = app_current_role())
      >= (SELECT r.rank FROM app_role r WHERE r.key = min_role),
    false
  )
$$;

REVOKE ALL ON FUNCTION app_role_at_least(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_role_at_least(text) TO app_public;

/* The policies keep their shape; only the organizer clause changes. Wrapped in
 * (SELECT …) so Postgres evaluates it once per statement. */
ALTER POLICY user_role_read ON user_role
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_role_at_least('organizer'))
  );

ALTER POLICY user_profile_read ON user_profile
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_role_at_least('organizer'))
  );

ALTER POLICY role_change_log_read ON role_change_log
  USING ((SELECT app_role_at_least('organizer')));

ALTER POLICY application_read ON application
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_role_at_least('organizer'))
  );

CREATE OR REPLACE FUNCTION grant_user_role(target uuid, new_role text) RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  caller      uuid := app_current_user_id();
  caller_role text := app_current_role();
  caller_rank int;
  new_rank    int;
  previous    text;
  target_rank int;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'no authenticated session';
  END IF;

  IF NOT app_role_at_least('organizer') THEN
    RAISE EXCEPTION 'insufficient privileges to change roles';
  END IF;

  /* Prevents demoting yourself into a lockout, and stops any self-escalation
     path from ever existing. */
  IF target = caller THEN
    RAISE EXCEPTION 'cannot change your own role';
  END IF;

  SELECT rank INTO new_rank FROM app_role WHERE key = new_role;
  IF new_rank IS NULL THEN
    RAISE EXCEPTION 'unknown role %', new_role;
  END IF;

  SELECT role INTO previous FROM user_role WHERE user_id = target;

  /* Below superadmin, a caller manages only what ranks strictly below them:
     they cannot grant their own rank or higher, and cannot touch anyone who
     already holds it. */
  IF caller_role <> 'superadmin' THEN
    SELECT rank INTO caller_rank FROM app_role WHERE key = caller_role;
    SELECT coalesce((SELECT rank FROM app_role WHERE key = previous), 0) INTO target_rank;

    IF new_rank >= caller_rank OR target_rank >= caller_rank THEN
      RAISE EXCEPTION 'insufficient privileges to change roles';
    END IF;
  END IF;

  INSERT INTO user_role (user_id, role, granted_by)
  VALUES (target, new_role, caller)
  ON CONFLICT (user_id) DO UPDATE
    SET role = excluded.role, granted_by = excluded.granted_by, granted_at = now();

  INSERT INTO role_change_log (target_user, old_role, new_role, changed_by)
  VALUES (target, previous, new_role, caller);
END
$$;

/* CREATE OR REPLACE keeps existing grants, but restate them so the function's
 * privileges are readable from this file alone. */
REVOKE ALL ON FUNCTION grant_user_role(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION grant_user_role(uuid, text) TO app_public;

/* Back to neondb_owner for db-migrate's bookkeeping write. */
RESET ROLE;
