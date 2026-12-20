import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";

interface UserRoleRow {
  role: string;
}

interface UserProfileRow {
  user_id: string;
  school: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Data access for the users domain.
 *
 * Internal to this folder — the app layer goes through `users.service.ts`.
 * Returns raw records and primitives; validation and fallbacks belong in the
 * service.
 *
 * Every query here is constrained by RLS to the user this instance was
 * constructed with, so `where user_id = …` predicates are belt-and-braces
 * rather than the thing keeping other users' rows out.
 */
export class UsersRepository extends BaseRepository {
  constructor(userId: string) {
    super(userId);
  }

  /**
   * The user's role as stored, or `null` when they have no `user_role` row.
   *
   * The absent case is normal: rows are only written when someone is promoted,
   * so every new sign-up has none. Without a row, `claim_role_invite()` applies a
   * pending invite for their verified email (staff-directory migration); `coalesce`
   * only calls it then, so users with a role pay nothing extra.
   */
  async findRole(): Promise<string | null> {
    const row = await this.queryOne<UserRoleRow>(
      (txn) => txn`
        select coalesce(
          (select role from user_role where user_id = ${this.userId}::uuid),
          claim_role_invite()
        ) as role`
    );

    return row?.role ?? null;
  }

  /** The user's profile row, or `null` if they have not created one yet. */
  async findProfile(): Promise<UserProfileRow | null> {
    return this.queryOne<UserProfileRow>(
      (txn) => txn`select user_id, school, created_at, updated_at from user_profile`
    );
  }
}
