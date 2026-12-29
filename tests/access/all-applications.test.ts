import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { applicationService } from "@/server/applications/applications.service";
import type { ApplicationFilter } from "@/types/application";

import {
  addSubmittedApplication,
  APPLICATION_ID,
  db,
  migrate,
  seed,
  USERS,
  uuid,
} from "./database";

vi.mock("@/config/db", async () => ({ sql: (await import("./database")).testSql }));

const DRAFT_ID = uuid(101);

beforeAll(migrate);
beforeEach(async () => {
  await seed();
  await db.query("INSERT INTO application (id, user_id) VALUES ($1, $2)", [
    DRAFT_ID,
    USERS.hacker.id,
  ]);
});

const list = (filter: ApplicationFilter, search = "", page = 1) =>
  applicationService.listAll(USERS.superadmin.id, { filter, search, page });

const idsOf = async (...args: Parameters<typeof list>) =>
  (await list(...args)).applications.map(({ id }) => id);

describe("the list of every application", () => {
  it("filters by status and always counts all of them", async () => {
    expect(await idsOf("submitted")).toEqual([APPLICATION_ID]);
    expect(await idsOf("draft")).toEqual([DRAFT_ID]);
    expect((await idsOf("all")).sort()).toEqual([APPLICATION_ID, DRAFT_ID]);
    expect((await list("draft")).counts).toEqual({ submitted: 1, draft: 1, all: 2 });
  });

  it("shows the account's name and email while a draft has no name", async () => {
    const [draft] = (await list("draft")).applications;
    expect(draft).toMatchObject({ name: "Hana Hacker", email: "hana@example.com" });
  });

  it("searches names, universities and programs, ignoring case", async () => {
    for (const search of ["ada app", "WATERLOO", "statis"]) {
      expect(await idsOf("all", search), search).toEqual([APPLICATION_ID]);
    }
    expect(await list("all", "%")).toMatchObject({ applications: [], total: 0, pages: 1 });
  });

  it("splits into pages", async () => {
    for (let n = 0; n < 100; n += 1) {
      await addSubmittedApplication(uuid(300 + n), uuid(500 + n));
    }
    const [first, second] = [await list("submitted"), await list("submitted", "", 2)];
    expect(first).toMatchObject({ total: 101, pages: 2 });
    expect(first.applications).toHaveLength(100);
    expect(second.applications).toHaveLength(1);
    expect(first.applications).not.toContainEqual(second.applications[0]);
  });
});

describe("one application", () => {
  it("opens in full, drafts included", async () => {
    const read = (id: string) => applicationService.getById(USERS.superadmin.id, id);
    expect(await read(APPLICATION_ID)).toMatchObject({
      status: "submitted",
      profile: { firstName: "Ada" },
      questions: { project: "A project" },
    });
    expect(await read(DRAFT_ID)).toMatchObject({ status: "draft" });
    expect(await read(uuid(999))).toBeNull();
    expect(await read("not-an-id")).toBeNull();
  });

  it("stays hidden from reviewers in the database too", async () => {
    expect(await applicationService.getById(USERS.reviewer.id, APPLICATION_ID)).toBeNull();
  });
});
