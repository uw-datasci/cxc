import { isRole, type Role } from "@/lib/auth/roles";

/** The signed-in caller's role from `GET /api/me`, or `null` if signed out or unverified. */
export async function fetchMyRole(): Promise<Role | null> {
  const response = await fetch("/api/me");
  if (!response.ok) return null;
  const body = (await response.json()) as { role?: unknown };
  return isRole(body.role) ? body.role : null;
}
