import fs from "node:fs";
import path from "node:path";

import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ROLES, type Role } from "@/lib/auth/roles";
import { staffNavFor } from "@/lib/staff/nav";

import { addReview, db, migrate, seed, USERS, uuid } from "./database";
import { signIn } from "./session";

vi.mock("@/config/db", async () => ({ sql: (await import("./database")).testSql }));
vi.mock("@/lib/auth/server", async () => ({ auth: (await import("./session")).testAuth }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: async () => {},
}));

const DESK: Role[] = ["volunteer", "organizer", "superadmin"];
const REVIEWERS: Role[] = ["reviewer", "organizer", "superadmin"];
const ORGANIZERS: Role[] = ["organizer", "superadmin"];
const SUPERADMINS: Role[] = ["superadmin"];

/** Who may open each page under app/(staff). A new page has to be added here. */
const ACCESS: Record<string, Role[]> = {
  "/staff": DESK,
  "/staff/lookup": DESK,
  "/staff/badges": DESK,
  "/staff/shifts": DESK,
  "/admin/applications": REVIEWERS,
  "/admin/applications/all": SUPERADMINS,
  "/admin/review": REVIEWERS,
  "/admin/review/practice": REVIEWERS,
  "/admin/review/mine": REVIEWERS,
  "/admin/review/mine/[reviewId]": REVIEWERS,
  "/admin/review/concerns": SUPERADMINS,
  "/admin/review/stats": ORGANIZERS,
  "/admin/admissions": ORGANIZERS,
  "/admin/admissions/rounds/[roundId]": ORGANIZERS,
  "/admin": ORGANIZERS,
  "/admin/people": ORGANIZERS,
  "/admin/events": ORGANIZERS,
  "/admin/announcements": ORGANIZERS,
  "/admin/guests": ORGANIZERS,
  "/admin/volunteers": ORGANIZERS,
  "/admin/judging": ORGANIZERS,
};

type Page = (props: unknown) => Promise<unknown>;

const PAGES_DIR = path.join(process.cwd(), "app/(staff)");
const ROUND_ID = uuid(200);

const pages = new Map<string, Page>();

beforeAll(async () => {
  await migrate();
  for (const file of fs.readdirSync(PAGES_DIR, { recursive: true, encoding: "utf8" })) {
    if (path.basename(file) !== "page.tsx") continue;
    pages.set(`/${path.dirname(file)}`, (await import(path.join(PAGES_DIR, file))).default);
  }
});

beforeEach(async () => {
  await seed();
  await db.query(
    `INSERT INTO decision_round (id, number, size, created_by, updated_by)
     VALUES ($1, 1, 10, $2, $2)`,
    [ROUND_ID, USERS.superadmin.id]
  );
  signIn(null);
});

/** The error Next throws for `notFound()` or `redirect()`, or null when the page renders. */
async function open(href: string, reviewId = uuid(999)): Promise<string | null> {
  try {
    await pages.get(href)!({
      params: Promise.resolve({ roundId: ROUND_ID, reviewId }),
      searchParams: Promise.resolve({}),
    });
    return null;
  } catch (error) {
    const digest = (error as { digest?: unknown }).digest;
    if (typeof digest !== "string") throw error;
    return digest;
  }
}

describe("staff pages", () => {
  it("are all listed here", () => {
    expect([...pages.keys()].sort()).toEqual(Object.keys(ACCESS).sort());
  });

  it.each(Object.entries(ACCESS))("%s is for %j", async (href, expected) => {
    const allowed: Role[] = [];
    for (const role of ROLES) {
      const user = USERS[role];
      await addReview({ reviewerId: user.id });
      const { rows } = await db.query<{ id: string }>(
        "SELECT id FROM review WHERE reviewer_id = $1",
        [user.id]
      );
      signIn(user);
      const refusal = await open(href, rows[0].id);
      if (refusal === null) allowed.push(role);
      else expect(refusal).toContain("404");
    }
    expect(allowed).toEqual(expected);
  });

  it.each(Object.keys(ACCESS))("%s sends signed-out visitors to sign in", async (href) => {
    expect(await open(href)).toMatch(/^NEXT_REDIRECT.*sign-in/);
  });

  it("show in the sidebar only for roles that can open them", () => {
    for (const role of ROLES) {
      const shown = staffNavFor(role).flatMap(({ items }) => items.map(({ href }) => href));
      const openable = Object.keys(ACCESS).filter(
        (href) => !href.includes("[") && ACCESS[href].includes(role)
      );
      expect(shown.sort(), role).toEqual(openable.sort());
    }
  });
});
