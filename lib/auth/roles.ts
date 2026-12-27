/**
 * The application's role list.
 *
 * Mirrored by the `app_role` table (see the auth-schema migration), which is
 * what `user_role.role` is foreign-keyed against. To add a role: add it here,
 * then `INSERT` it into `app_role` — no schema migration needed, because the
 * role list is data rather than an enum type.
 *
 * Keep the two in sync. A role present here but missing from `app_role` cannot
 * be granted; a role in `app_role` but missing here is invisible to the type
 * system and will not satisfy any guard.
 */
export const ROLES = [
  "user",
  "hacker",
  "volunteer",
  "reviewer",
  "organizer",
  "superadmin",
] as const;

export type Role = (typeof ROLES)[number];

/** Role assigned when a user has no `user_role` row — every new sign-up. */
export const DEFAULT_ROLE: Role = "user";

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Mirrors `app_role.rank`; keep in sync. */
export const ROLE_RANK: Record<Role, number> = {
  user: 0,
  hacker: 10,
  volunteer: 20,
  reviewer: 25,
  organizer: 30,
  superadmin: 40,
};

/** Mirrors `app_role.label`. */
export const ROLE_LABEL: Record<Role, string> = {
  user: "User",
  hacker: "Hacker",
  volunteer: "Volunteer",
  reviewer: "Reviewer",
  organizer: "Organizer",
  superadmin: "Superadmin",
};

/** `role` ranks at or above `min`. SQL twin: `app_role_at_least()`. */
export function roleAtLeast(role: Role, min: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[min];
}

/**
 * Whether `role` satisfies a gate that admits `allowed`.
 *
 * `superadmin` sits above every other role and passes every gate, so a gate
 * never has to list it. The database applies the same rule through
 * `app_role_at_least()` in RLS policies.
 */
export function hasRole(role: Role, allowed: readonly Role[]): boolean {
  return role === "superadmin" || allowed.includes(role);
}

/** Roles `caller` may grant. Mirrors `grant_user_role()`: superadmin any, organizer strictly below. */
export function grantableRoles(caller: Role): Role[] {
  if (!roleAtLeast(caller, "organizer")) return [];
  if (caller === "superadmin") return [...ROLES];
  return ROLES.filter((role) => ROLE_RANK[role] < ROLE_RANK[caller]);
}

/** Mirrors `grant_user_role()`. Self-changes are refused separately. */
export function canChangeRole(caller: Role, current: Role, next: Role): boolean {
  if (!roleAtLeast(caller, "organizer")) return false;
  if (caller === "superadmin") return true;
  return ROLE_RANK[current] < ROLE_RANK[caller] && ROLE_RANK[next] < ROLE_RANK[caller];
}

/**
 * Lowest role that can review applications. SQL twin: `app_can_review()`; change both together.
 */
export const REVIEWER_MIN_ROLE: Role = "reviewer";

/**
 * Who works the desk. Reviewers rank above volunteers but only review, so gate desk tools with
 * this list (`hasRole`), never with a minimum role of volunteer.
 */
export const DESK_ROLES: readonly Role[] = ["volunteer", "organizer"];

/** Volunteers, reviewers and up run CxC, so they can't apply to it. Mirrors the `application` RLS policies. */
export function canApply(role: Role): boolean {
  return !roleAtLeast(role, "volunteer");
}
