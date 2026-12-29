import fs from "node:fs";
import path from "node:path";

import { PGlite, type Transaction } from "@electric-sql/pglite";

import type { Role } from "@/lib/auth/roles";

/**
 * An in-memory Postgres with every migration applied, for testing who can read and write what.
 * It has one connection, so it can't show two people racing for the same row.
 */

const SQL_DIR = path.join(process.cwd(), "migrations/sqls");

/** What Neon sets up before our first migration: its owner role, its auth schema, our roles. */
const NEON_SETUP = `
  CREATE ROLE neondb_owner CREATEROLE;
  ALTER DATABASE postgres OWNER TO neondb_owner;
  SET SESSION AUTHORIZATION neondb_owner;
  CREATE ROLE app_admin LOGIN;
  CREATE ROLE app_public LOGIN;
  CREATE SCHEMA neon_auth;
  CREATE TABLE neon_auth."user" (
    id              uuid PRIMARY KEY,
    name            text NOT NULL,
    email           text NOT NULL UNIQUE,
    "emailVerified" boolean NOT NULL DEFAULT true,
    "createdAt"     timestamptz NOT NULL DEFAULT now()
  );
  SET SESSION AUTHORIZATION postgres;
`;

export type TestUser = { id: string; name: string; email: string };

/** One account per role. `applicant` has no role and a submitted application. */
export const USERS = {
  user: person(1, "Uma User"),
  hacker: person(2, "Hana Hacker"),
  volunteer: person(3, "Vic Volunteer"),
  reviewer: person(4, "Rae Reviewer"),
  organizer: person(5, "Ola Organizer"),
  superadmin: person(6, "Sam Superadmin"),
  otherReviewer: person(7, "Ravi Reviewer"),
  applicant: person(8, "Ada Applicant"),
} satisfies Record<Role, TestUser> & Record<string, TestUser>;

const STORED_ROLES: [keyof typeof USERS, Role][] = [
  ["hacker", "hacker"],
  ["volunteer", "volunteer"],
  ["reviewer", "reviewer"],
  ["otherReviewer", "reviewer"],
  ["organizer", "organizer"],
  ["superadmin", "superadmin"],
];

/** Ada's application, the only one submitted. */
export const APPLICATION_ID = uuid(100);

export function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function person(n: number, name: string): TestUser {
  return { id: uuid(n), name, email: `${name.split(" ")[0].toLowerCase()}@example.com` };
}

export const db = new PGlite();

export function migrationNames(): string[] {
  return fs
    .readdirSync(SQL_DIR)
    .filter((file) => file.endsWith("-up.sql"))
    .map((file) => file.replace(/-up\.sql$/, ""))
    .sort();
}

/** Runs a migration as Neon's owner, which isn't a superuser, like `pnpm migrate` does. */
export async function runMigration(name: string, direction: "up" | "down"): Promise<void> {
  const file = `${name}-${direction}.sql`;
  await db.exec("SET SESSION AUTHORIZATION neondb_owner");
  try {
    await db.exec(fs.readFileSync(path.join(SQL_DIR, file), "utf8"));
  } catch (error) {
    throw new Error(`${file} failed: ${error instanceof Error ? error.message : error}`);
  } finally {
    await db.exec("SET SESSION AUTHORIZATION postgres");
  }
}

export async function migrate(): Promise<void> {
  await db.exec(NEON_SETUP);
  for (const name of migrationNames()) await runMigration(name, "up");
}

/** Empties every table the tests write, then adds the accounts, roles and Ada's application. */
export async function seed(): Promise<void> {
  await db.exec(`
    TRUNCATE neon_auth."user", user_role, role_change_log, role_invite, application, review,
      review_assignment, review_edit, review_recusal, concern_resolution, practice_review,
      decision_round, decision_round_override
  `);
  for (const { id, name, email } of Object.values(USERS)) {
    await db.query(`INSERT INTO neon_auth."user" (id, name, email) VALUES ($1, $2, $3)`, [
      id,
      name,
      email,
    ]);
  }
  for (const [key, role] of STORED_ROLES) {
    await db.query("INSERT INTO user_role (user_id, role) VALUES ($1, $2)", [
      USERS[key].id,
      role,
    ]);
  }
  await addSubmittedApplication(APPLICATION_ID, USERS.applicant.id);
}

export async function addSubmittedApplication(id: string, userId: string): Promise<void> {
  await db.query(
    `INSERT INTO application (
       id, user_id, status, submitted_at, first_name, last_name, age, phone, country,
       university, program, year_of_study, dietary_restrictions, tshirt_size,
       hackathon_experience, hackathons_attended, skills, discord, github, resume_key,
       answer_project, answer_ai_hallucination, answer_prompt, answer_cxc_name,
       mlh_code_of_conduct, mlh_data_sharing, cxc_terms
     ) VALUES (
       $1, $2, 'submitted', now(), 'Ada', 'Applicant', 20, '+15195550100', 'Canada',
       'University of Waterloo', 'Statistics', '2', 'None', 'M',
       '{hacker}', '1', '{python}', 'ada', 'https://github.com/ada', 'resumes/ada.pdf',
       'A project', 'A hallucination', 'A prompt', 'A name',
       true, true, true
     )`,
    [id, userId]
  );
}

type ReviewSeed = { reviewerId: string; score?: number; concern?: string };

/** A finished review of Ada's application, written directly rather than through the flow. */
export async function addReview({ reviewerId, score = 3, concern }: ReviewSeed): Promise<void> {
  await db.query(
    `INSERT INTO review (
       application_id, reviewer_id, rubric_version, scores, weighted, opened_at,
       concern_kind, concern_note, concern_raised_at
     ) VALUES (
       $1, $2, 'test', $3, $4, now(),
       $5, $6, CASE WHEN $6::text IS NOT NULL THEN now() END
     )`,
    [
      APPLICATION_ID,
      reviewerId,
      { technical: score, non_technical: score, fit: score, resume: score },
      score,
      concern ? "plagiarism" : null,
      concern ?? null,
    ]
  );
}

/** Runs `work` the way a request does: as app_public, with `app.user_id` set. */
function asRequest<T>(userId: string | null, work: (tx: Transaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.exec("SET LOCAL ROLE app_public");
    if (userId) await tx.query("SELECT set_config('app.user_id', $1, true)", [userId]);
    return work(tx);
  });
}

/** One statement straight to the database, skipping every check the app makes. */
export async function queryAs<T = Record<string, unknown>>(
  user: TestUser,
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  return asRequest(user.id, async (tx) => (await tx.query<T>(text, params)).rows);
}

/** Whether the database allows a statement. Always rolled back. */
export async function isAllowed(
  user: TestUser,
  text: string,
  params: unknown[] = []
): Promise<boolean> {
  try {
    await asRequest(user.id, async (tx) => {
      await tx.query(text, params);
      await tx.rollback();
    });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // Anything else is a broken test, not a refusal.
    if (/row-level security|permission denied|insufficient privileges/.test(message)) {
      return false;
    }
    throw error;
  }
}

/* ---- Stand-in for `sql` in config/db.ts ---- */

class Fragment {
  constructor(
    private readonly strings: TemplateStringsArray,
    private readonly values: unknown[]
  ) {}

  /** The query text with $1, $2, … and its values, with nested fragments written in place. */
  build(params: unknown[] = []): { text: string; params: unknown[] } {
    const text = this.strings.reduce((query, part, index) => {
      const value = this.values[index - 1];
      if (value instanceof Fragment) return query + value.build(params).text + part;
      params.push(value);
      return `${query}$${params.length}${part}`;
    });
    return { text, params };
  }
}

const fragment = (strings: TemplateStringsArray, ...values: unknown[]) =>
  new Fragment(strings, values);

/** The part of Neon's client that `BaseRepository` uses, on the test database. */
export const testSql = {
  transaction: (build: (txn: typeof fragment) => Fragment[]) =>
    asRequest(null, async (tx) => {
      const results: unknown[][] = [];
      for (const query of build(fragment)) {
        const { text, params } = query.build();
        results.push((await tx.query(text, params)).rows as unknown[]);
      }
      return results;
    }),
};
