import fs from "node:fs";
import path from "node:path";

import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ROLES, type Role } from "@/lib/auth/roles";

import { migrate, seed, USERS, uuid } from "./database";
import { signIn } from "./session";

vi.mock("@/config/db", async () => ({ sql: (await import("./database")).testSql }));
vi.mock("@/lib/auth/server", async () => ({ auth: (await import("./session")).testAuth }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: async () => {},
}));

const REVIEWERS: Role[] = ["reviewer", "organizer", "superadmin"];
const ORGANIZERS: Role[] = ["organizer", "superadmin"];
const SUPERADMINS: Role[] = ["superadmin"];

/** Who may call each route under app/api/admin. A new route has to be added here. */
const ACCESS: Record<string, Role[]> = {
  "GET admissions/applications/[applicationId]": ORGANIZERS,
  "GET admissions/ranking": SUPERADMINS,
  "POST admissions/rounds": SUPERADMINS,
  "PUT admissions/rounds/[roundId]": SUPERADMINS,
  "DELETE admissions/rounds/[roundId]": SUPERADMINS,
  "PUT admissions/rounds/[roundId]/overrides/[applicationId]": SUPERADMINS,
  "DELETE admissions/rounds/[roundId]/overrides/[applicationId]": SUPERADMINS,
  "GET applications/[applicationId]": SUPERADMINS,
  "GET applications/[applicationId]/resume": SUPERADMINS,
  "PUT review/[applicationId]/draft": REVIEWERS,
  "POST review/[applicationId]/recuse": REVIEWERS,
  "GET review/[applicationId]/resume": REVIEWERS,
  "POST review/[applicationId]/submit": REVIEWERS,
  "POST review/concerns/[applicationId]": SUPERADMINS,
  "GET review/concerns/[applicationId]/applicant": SUPERADMINS,
  "POST review/next": REVIEWERS,
  "POST review/practice/[practiceId]": REVIEWERS,
  "PUT review/reviews/[reviewId]": REVIEWERS,
  "GET review/stats": ORGANIZERS,
};

type Handler = (request: Request, context: unknown) => Promise<Response>;

const API_DIR = path.join(process.cwd(), "app/api/admin");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const handlers = new Map<string, Handler>();

beforeAll(async () => {
  await migrate();
  for (const file of fs.readdirSync(API_DIR, { recursive: true, encoding: "utf8" })) {
    if (path.basename(file) !== "route.ts") continue;
    const route = await import(path.join(API_DIR, file));
    for (const method of METHODS) {
      if (route[method]) handlers.set(`${method} ${path.dirname(file)}`, route[method]);
    }
  }
});

beforeEach(async () => {
  await seed();
  signIn(null);
});

/** Calls a route with an empty body and ids that don't exist. */
async function call(route: string) {
  const [method] = route.split(" ");
  let reached = false;
  const id = uuid(999);
  // Only the handler reads params, so this tells its own 404 from the guard's.
  const context = {
    get params() {
      reached = true;
      return Promise.resolve({
        applicationId: id,
        roundId: id,
        reviewId: id,
        practiceId: "none",
      });
    },
  };
  const request = new Request("http://localhost/api", {
    method,
    body: method === "GET" ? undefined : "{}",
  });
  const { status } = await handlers.get(route)!(request, context);
  return { status, allowed: reached || status !== 404 };
}

describe("admin API routes", () => {
  it("are all listed here", () => {
    expect([...handlers.keys()].sort()).toEqual(Object.keys(ACCESS).sort());
  });

  it.each(Object.entries(ACCESS))("%s is for %j", async (route, expected) => {
    const allowed: Role[] = [];
    for (const role of ROLES) {
      signIn(USERS[role]);
      const result = await call(route);
      expect(result.status, `${role} got a server error`).toBeLessThan(500);
      if (result.allowed) allowed.push(role);
    }
    expect(allowed).toEqual(expected);
  });

  it.each(Object.keys(ACCESS))(
    "%s turns away signed-out and unverified callers",
    async (route) => {
      expect((await call(route)).status).toBe(401);
      signIn(USERS.superadmin, { emailVerified: false });
      expect((await call(route)).status).toBe(403);
    }
  );
});
