import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";

import type { Person, PersonName, RoleInvite, TeamLogEntry } from "@/types/people";

/**
 * Data access for the staff directory. Internal to this folder. Each call goes through a
 * `staff_*` SECURITY DEFINER function (staff-directory migration) that checks the caller's rank.
 * Columns are aliased to the app types' keys; the service still normalizes `role`.
 */
export class PeopleRepository extends BaseRepository {
  constructor(userId: string) {
    super(userId);
  }

  async findUsers(query: string, teamOnly: boolean, limit: number): Promise<Person[]> {
    return this.query<Person>(
      (txn) => txn`
        select user_id as "userId", name, email, role, joined_at as "joinedAt"
        from staff_find_users(${query}, ${teamOnly}, ${limit})`
    );
  }

  async getUser(targetId: string): Promise<Person | null> {
    return this.queryOne<Person>(
      (txn) => txn`
        select user_id as "userId", name, email, role, joined_at as "joinedAt"
        from staff_get_user(${targetId}::uuid)`
    );
  }

  async findNames(userIds: string[]): Promise<PersonName[]> {
    return this.query<PersonName>(
      (txn) => txn`
        select user_id as "userId", name, email from staff_names(${userIds}::uuid[])`
    );
  }

  async findReviewers(): Promise<PersonName[]> {
    return this.query<PersonName>(
      (txn) => txn`select user_id as "userId", name, email from staff_reviewers()`
    );
  }

  async teamLog(limit: number): Promise<TeamLogEntry[]> {
    return this.query<TeamLogEntry>(
      (txn) => txn`
        select
          id::text           as "id",
          target_name        as "targetName",
          target_email       as "targetEmail",
          old_role           as "oldRole",
          new_role           as "newRole",
          changed_by_name    as "changedByName",
          changed_at         as "changedAt"
        from staff_team_log(${limit})`
    );
  }

  async listInvites(): Promise<RoleInvite[]> {
    return this.query<RoleInvite>(
      (txn) => txn`
        select email, role, invited_by_name as "invitedByName", invited_at as "invitedAt"
        from staff_list_invites()`
    );
  }

  /** `invite_user_role()` re-checks rank; returns `'invited'` or `'has_account'`. */
  async invite(email: string, role: string): Promise<string> {
    const row = await this.queryOne<{ status: string }>(
      (txn) => txn`select invite_user_role(${email}, ${role}) as status`
    );
    return row?.status ?? "invited";
  }

  async revokeInvite(email: string): Promise<boolean> {
    const row = await this.queryOne<{ revoked: boolean }>(
      (txn) => txn`select revoke_role_invite(${email}) as revoked`
    );
    return row?.revoked ?? false;
  }

  /** `grant_user_role()` re-checks rank, self-change and audit-logs the change. */
  async grantRole(targetId: string, role: string): Promise<void> {
    await this.query((txn) => txn`select grant_user_role(${targetId}::uuid, ${role})`);
  }
}
