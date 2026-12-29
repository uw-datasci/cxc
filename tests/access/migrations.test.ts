import { beforeAll, expect, it } from "vitest";

import { db, migrate, migrationNames, queryAs, runMigration, seed, USERS } from "./database";

beforeAll(migrate);

it("undoes and redoes the reviewer role, turning reviewers back into users", async () => {
  await seed();
  await queryAs(USERS.organizer, "SELECT invite_user_role('new@example.com', 'reviewer')");

  const names = migrationNames();
  const later = names.slice(names.findIndex((name) => name.endsWith("add-reviewer-role")));
  for (const name of later.toReversed()) await runMigration(name, "down");

  const { rows } = await db.query("SELECT role FROM user_role WHERE user_id = $1", [
    USERS.reviewer.id,
  ]);
  expect(rows).toEqual([{ role: "user" }]);
  expect((await db.query("SELECT 1 FROM role_invite")).rows).toEqual([]);
  expect(await queryAs(USERS.organizer, "SELECT app_can_review() AS can")).toEqual([
    { can: true },
  ]);

  for (const name of later) await runMigration(name, "up");
  await seed();
  expect(await queryAs(USERS.reviewer, "SELECT app_can_review() AS can")).toEqual([
    { can: true },
  ]);
});
