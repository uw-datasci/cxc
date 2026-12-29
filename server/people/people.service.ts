import "server-only";

import { createElement } from "react";

import { canChangeRole, DEFAULT_ROLE, isRole, ROLE_LABEL, type Role } from "@/lib/auth/roles";
import { isEmail, isUuid } from "@/lib/utils/validation";
import { emailService } from "@/server/email/email.service";
import {
  RoleInviteEmail,
  roleInviteSubject,
  roleInviteText,
} from "@/server/email/templates/role-invite";
import type { AuthContext } from "@/types/auth";
import type {
  ChangeRoleResult,
  InviteResult,
  Person,
  PersonName,
  RoleInvite,
  TeamLogEntry,
} from "@/types/people";

import { PeopleRepository } from "./people.repository";

/** Unknown stored roles read as the base role, failing closed like `UserService.getRole`. */
function toRole(value: string | null): Role {
  return isRole(value) ? value : DEFAULT_ROLE;
}

/** Staff directory and role changes. Stateless; use the shared {@link peopleService}. */
class PeopleService {
  /** Organizer+: people matching `query` by name or email; `teamOnly` keeps organizer and above. */
  async search(userId: string, query: string, teamOnly = false): Promise<Person[]> {
    const rows = await new PeopleRepository(userId).findUsers(
      query.trim().slice(0, 100),
      teamOnly,
      teamOnly ? 50 : 25
    );
    return rows.map((row) => ({ ...row, role: toRole(row.role) }));
  }

  /** Organizer+: names and emails by user id. Deleted accounts are left out. */
  async namesFor(userId: string, userIds: string[]): Promise<Map<string, PersonName>> {
    if (userIds.length === 0) return new Map();
    const rows = await new PeopleRepository(userId).findNames([...new Set(userIds)]);
    return new Map(rows.map((row) => [row.userId, row]));
  }

  /** Organizer+: everyone who can review, including people who haven't started. */
  async reviewers(userId: string): Promise<PersonName[]> {
    return new PeopleRepository(userId).findReviewers();
  }

  /** Superadmin: recent changes into or out of the CxC team. */
  async teamLog(userId: string): Promise<TeamLogEntry[]> {
    const rows = await new PeopleRepository(userId).teamLog(50);
    return rows.map((row) => ({
      ...row,
      oldRole: row.oldRole === null ? null : toRole(row.oldRole),
      newRole: toRole(row.newRole),
    }));
  }

  /** Organizer+: invites not yet claimed, newest first. */
  async listInvites(userId: string): Promise<RoleInvite[]> {
    const rows = await new PeopleRepository(userId).listInvites();
    return rows.map((row) => ({ ...row, role: toRole(row.role) }));
  }

  /**
   * Saves an invite, then emails it. The role applies when the person signs up and verifies
   * this address. A failed email still leaves the invite saved (`emailed: false`).
   */
  async invite(caller: AuthContext, rawEmail: unknown, role: unknown): Promise<InviteResult> {
    if (!isRole(role) || role === DEFAULT_ROLE) return { ok: false, reason: "unknown_role" };
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    if (email.length > 254 || !isEmail(email)) return { ok: false, reason: "invalid_email" };
    if (!canChangeRole(caller.role, DEFAULT_ROLE, role)) {
      return { ok: false, reason: "forbidden" };
    }

    const status = await new PeopleRepository(caller.userId).invite(email, role);
    if (status === "has_account") return { ok: false, reason: "has_account" };

    const props = { email, roleLabel: ROLE_LABEL[role], inviterName: caller.name };
    try {
      await emailService.send({
        to: email,
        subject: roleInviteSubject(props.roleLabel),
        template: createElement(RoleInviteEmail, props),
        text: roleInviteText(props),
      });
      return { ok: true, emailed: true };
    } catch {
      return { ok: true, emailed: false };
    }
  }

  /** Organizer+: withdraws an invite for a role the caller could grant. */
  async revokeInvite(caller: AuthContext, email: string): Promise<boolean> {
    const repository = new PeopleRepository(caller.userId);
    const invite = (await repository.listInvites()).find((row) => row.email === email);
    if (!invite || !canChangeRole(caller.role, DEFAULT_ROLE, toRole(invite.role))) return false;
    return repository.revokeInvite(email);
  }

  /** Checks the rank rule up front so refusals are returned; `grant_user_role()` is the backstop. */
  async changeRole(
    caller: AuthContext,
    targetId: string,
    next: unknown
  ): Promise<ChangeRoleResult> {
    if (!isRole(next)) return { ok: false, reason: "unknown_role" };
    if (!isUuid(targetId)) return { ok: false, reason: "not_found" };
    if (targetId === caller.userId) return { ok: false, reason: "self" };

    const repository = new PeopleRepository(caller.userId);
    const target = await repository.getUser(targetId);
    if (!target) return { ok: false, reason: "not_found" };
    if (!canChangeRole(caller.role, toRole(target.role), next)) {
      return { ok: false, reason: "forbidden" };
    }

    if (target.role !== next) await repository.grantRole(targetId, next);
    return { ok: true };
  }
}

export const peopleService = new PeopleService();
