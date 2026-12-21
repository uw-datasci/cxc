import type { Role } from "@/lib/auth/roles";

export type Person = {
  userId: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: Date;
};

export type PersonName = Pick<Person, "userId" | "name" | "email">;

export type TeamLogEntry = {
  id: string;
  targetName: string | null;
  targetEmail: string | null;
  oldRole: Role | null;
  newRole: Role;
  changedByName: string | null;
  changedAt: Date;
};

export type ChangeRoleResult =
  { ok: true } | { ok: false; reason: "self" | "forbidden" | "unknown_role" | "not_found" };

export type RoleInvite = {
  email: string;
  role: Role;
  invitedByName: string | null;
  invitedAt: Date;
};

export type InviteResult =
  | { ok: true; emailed: boolean }
  | { ok: false; reason: "invalid_email" | "unknown_role" | "forbidden" | "has_account" };

export type RoleFormState =
  | { status: "idle" }
  | { status: "saved"; message?: string }
  | { status: "error"; message: string };
