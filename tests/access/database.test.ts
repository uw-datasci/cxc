import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  canApply,
  canChangeRole,
  REVIEWER_MIN_ROLE,
  ROLE_LABEL,
  ROLE_RANK,
  roleAtLeast,
  ROLES,
  type Role,
} from "@/lib/auth/roles";

import {
  addReview,
  APPLICATION_ID,
  db,
  isAllowed,
  migrate,
  queryAs,
  seed,
  USERS,
} from "./database";

/** What the database allows each role by itself, with every check in the app skipped. */

beforeAll(migrate);
beforeEach(seed);

const CLAIM = "SELECT application_id FROM review_claim_next(2, 1, 20, 1, '{}')";

/** The roles `check` is true for, in rank order. */
async function rolesWhere(check: (role: Role) => Promise<boolean>): Promise<Role[]> {
  const allowed: Role[] = [];
  for (const role of ROLES) if (await check(role)) allowed.push(role);
  return allowed;
}

const rolesAllowed = (text: string, params?: unknown[]) =>
  rolesWhere((role) => isAllowed(USERS[role], text, params));

const rolesSeeing = (text: string) =>
  rolesWhere(async (role) => (await queryAs(USERS[role], text)).length > 0);

describe("the app and the database agree on", () => {
  it("the role list", async () => {
    const { rows } = await db.query("SELECT key, label, rank FROM app_role ORDER BY rank");
    expect(rows).toEqual(
      ROLES.map((key) => ({ key, label: ROLE_LABEL[key], rank: ROLE_RANK[key] }))
    );
  });

  it("who can review", async () => {
    expect(await rolesSeeing("SELECT 1 WHERE app_can_review()")).toEqual(
      ROLES.filter((role) => roleAtLeast(role, REVIEWER_MIN_ROLE))
    );
  });

  it("who can apply", async () => {
    const start = "INSERT INTO application (user_id) VALUES (app_current_user_id())";
    expect(await rolesAllowed(start)).toEqual(ROLES.filter(canApply));
  });

  it("every role change", async () => {
    const target = USERS.applicant.id;
    for (const current of ROLES) {
      await db.query(
        `INSERT INTO user_role (user_id, role) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET role = excluded.role`,
        [target, current]
      );
      for (const next of ROLES) {
        expect(
          await rolesAllowed("SELECT grant_user_role($1, $2)", [target, next]),
          `${current} to ${next}`
        ).toEqual(ROLES.filter((caller) => canChangeRole(caller, current, next)));
      }
    }
  });
});

describe("reviewing", () => {
  it("lets reviewers and up claim an application", async () => {
    expect(await rolesAllowed(CLAIM)).toEqual(["reviewer", "organizer", "superadmin"]);
    expect(await queryAs(USERS.reviewer, CLAIM)).toEqual([{ application_id: APPLICATION_ID }]);
  });

  it("shows reviewers their own reviews only", async () => {
    await addReview({ reviewerId: USERS.otherReviewer.id });
    expect(await rolesSeeing("SELECT 1 FROM review")).toEqual(["organizer", "superadmin"]);
    expect(await queryAs(USERS.otherReviewer, "SELECT 1 FROM review")).toHaveLength(1);
  });

  it("hides applications a reviewer doesn't hold", async () => {
    const read = `SELECT id FROM review_applications('{${APPLICATION_ID}}')`;
    expect(await queryAs(USERS.reviewer, read)).toEqual([]);

    await queryAs(USERS.reviewer, CLAIM);
    expect(await queryAs(USERS.reviewer, read)).toHaveLength(1);
    expect(await queryAs(USERS.otherReviewer, read)).toEqual([]);
  });

  it("never lets reviewers read the application itself, which has the name", async () => {
    await queryAs(USERS.reviewer, CLAIM);
    expect(await rolesSeeing("SELECT 1 FROM application")).toEqual(["organizer", "superadmin"]);
  });

  it("drops an application once its applicant becomes a reviewer", async () => {
    await queryAs(USERS.organizer, "SELECT grant_user_role($1, 'reviewer')", [
      USERS.applicant.id,
    ]);
    expect(await queryAs(USERS.reviewer, CLAIM)).toEqual([{ application_id: null }]);
  });

  it("only takes writes through the review functions, whoever asks", async () => {
    for (const write of [
      `INSERT INTO review_assignment (application_id, reviewer_id, expires_at)
       VALUES ('${APPLICATION_ID}', app_current_user_id(), now())`,
      "UPDATE review SET weighted = 5",
      "DELETE FROM review",
      "DELETE FROM review_recusal",
    ]) {
      expect(await rolesAllowed(write), write).toEqual([]);
    }
  });
});

describe("Concerns", () => {
  const settle = `
    INSERT INTO concern_resolution (application_id, outcome, note, resolved_by)
    VALUES ('${APPLICATION_ID}', 'cleared', 'Checked', app_current_user_id())`;

  beforeEach(() => addReview({ reviewerId: USERS.otherReviewer.id, concern: "Copied" }));

  it("are settled by superadmins only", async () => {
    expect(await rolesAllowed(settle)).toEqual(["superadmin"]);
  });

  it("show how they were settled to superadmins only", async () => {
    await queryAs(USERS.superadmin, settle);
    expect(await rolesSeeing("SELECT 1 FROM concern_resolution")).toEqual(["superadmin"]);
  });

  it("open the application to superadmins, and to the reviewer who wrote it", async () => {
    const read = `SELECT id FROM review_applications('{${APPLICATION_ID}}')`;
    expect(await queryAs(USERS.superadmin, read)).toHaveLength(1);
    expect(await queryAs(USERS.otherReviewer, read)).toHaveLength(1);
    expect(await queryAs(USERS.organizer, read)).toEqual([]);
    expect(await queryAs(USERS.reviewer, read)).toEqual([]);
  });
});

describe("staff data", () => {
  it.each([
    "SELECT * FROM application_scores(2, 1, 20)",
    "SELECT * FROM staff_find_users('')",
    `SELECT * FROM staff_get_user('${USERS.hacker.id}')`,
    `SELECT * FROM staff_names('{${USERS.hacker.id}}')`,
    "SELECT * FROM staff_reviewers()",
    "SELECT * FROM staff_list_invites()",
    "SELECT invite_user_role('new@example.com', 'reviewer')",
  ])("is for organizers and up: %s", async (text) => {
    expect(await rolesAllowed(text)).toEqual(["organizer", "superadmin"]);
  });

  it("keeps offer rounds to organizers, and changes to superadmins", async () => {
    const create = `
      INSERT INTO decision_round (number, size, created_by, updated_by)
      VALUES (1, 10, app_current_user_id(), app_current_user_id())`;
    expect(await rolesAllowed(create)).toEqual(["superadmin"]);

    await queryAs(USERS.superadmin, create);
    expect(await rolesSeeing("SELECT 1 FROM decision_round")).toEqual([
      "organizer",
      "superadmin",
    ]);
  });

  it("never lets anyone write roles directly", async () => {
    expect(await rolesAllowed("UPDATE user_role SET role = 'superadmin'")).toEqual([]);
    expect(
      await rolesAllowed(
        "INSERT INTO user_role (user_id, role) VALUES (app_current_user_id(), 'superadmin')"
      )
    ).toEqual([]);
  });
});
