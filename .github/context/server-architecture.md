# Server & API Architecture — Reference for AI Agents

Read this before adding or changing API routes, Server Actions, data fetching in Server
Components, services, repositories, or database tables.

Related, more detailed references:

- `server/README.md` — the server folder spec, including the RLS rationale
- `.github/context/raft-reference.md` — the Raft SDK (`withRaft`, `RaftResponse`)
- `lib/auth/guard.ts` — `withAuth`, `requireUser`, `requireRole`, `requireMinRole`, `getAuthContext`
- `lib/staff/` — staff portal nav registry (`STAFF_NAV`) and `requireStaffPage`
- The `users` domain (`server/users/`) and `app/api/me/route.ts` — the working reference
  implementation

This doc is the canonical guide to how those pieces fit together. `AGENTS.md`,
`.github/copilot-instructions.md`, and `.cursor/rules/server-architecture.mdc` carry a
condensed cheat sheet of it — update them together.

---

## 1. The request path

Every server-side read or write follows the same path, and each layer only talks to the
one directly below it:

```
Entry point              app/api/**/route.ts · Server Action · Server Component
   │   authenticates:     withAuth(...)       · requireUser() / requireRole()
   ▼
Service                  server/{domain}/{domain}.service.ts
   │   business rules, validation, fallbacks, cross-domain orchestration
   ▼
Repository               server/{domain}/{domain}.repository.ts   (extends BaseRepository)
   │   SQL only; runs every query with app.user_id set
   ▼
Postgres (Neon)          Row-Level Security policies decide which rows are visible
```

- **The entry point knows HTTP and auth. The service knows the rules. The repository knows
  SQL.** Nothing skips a layer.
- **Code is organized by domain, not by layer.** `server/applications/` holds both the
  service and the repository. There are no top-level `services/` or `repositories/`
  folders; `server/shared/` is the only exception, and it holds infrastructure.
- **Identity is bound at construction.** Services and repositories take the caller's
  `userId` in their constructor, so no method can forget to scope itself.

### What each layer may do

| Layer | Owns | May import | Must not |
| --- | --- | --- | --- |
| Route handler (`app/api/**/route.ts`) | HTTP: parsing the request, choosing the status code, the response shape | `withAuth` / Raft, **services**, types | Import repositories or `@/config/db`; build `NextResponse` by hand; hold business rules |
| Server Action / Server Component | Auth gate, then calling services | `requireUser` / `requireRole`, **services** | Same as above |
| Service (`{domain}.service.ts`) | Use cases, validation, defaults and fallbacks, authorization decisions beyond RLS, mapping rows to DTOs | Its **own** repository, **other domains' services**, `lib/*`, types | Import another domain's repository; know about `Request` / `Response` / HTTP status |
| Repository (`{domain}.repository.ts`) | Parameterised SQL through `this.query` / `this.queryOne` / `this.transaction` | `BaseRepository`, row types | Contain business rules; be imported from outside its folder; use `sql` / `adminSql` directly |

These boundaries are enforced, not just conventional. An ESLint rule
(`eslint.config.mjs`) blocks `@/config/db` and `@/server/*/*.repository` from `app/`,
`components/`, and `lib/`. `"server-only"` keeps services and repositories out of client
bundles.

---

## 2. Naming

Follow the existing `users` domain:

| Thing | Pattern | Example |
| --- | --- | --- |
| Domain folder | plural noun | `server/applications/` |
| Repository file / class | `{domain}.repository.ts` / `{Domain}Repository` (plural) | `applications.repository.ts` / `ApplicationsRepository` |
| Service file / class | `{domain}.service.ts` / `{Entity}Service` (singular) | `applications.service.ts` / `ApplicationService` |
| Row types | `{Table}Row` interfaces, private to the repository file | `ApplicationRow` |
| Shared DTOs / types | `types/{entity}.ts` when the client or another domain needs them | `types/application.ts` |
| API route | `app/api/{resource}/route.ts`, `[id]/route.ts` for one item | `app/api/applications/[id]/route.ts` |
| Client fetchers | `lib/api/{resource}.ts` | `lib/api/applications.ts` |

---

## 3. Adding a domain, step by step

The worked example is a hacker `applications` domain. It is illustrative — adapt the names
and columns.

### 3.1 Migration: table, RLS, and policies together

```bash
pnpm migrate:create add-applications   # creates the .js wrapper plus -up.sql / -down.sql files
```

```sql
-- migrations/sqls/<timestamp>-add-applications-up.sql
CREATE TABLE application (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL,
  status     text NOT NULL DEFAULT 'submitted',
  essay      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE application ENABLE ROW LEVEL SECURITY;

CREATE POLICY application_read ON application
  FOR SELECT TO app_public
  USING (
    user_id = (SELECT app_current_user_id())
    OR (SELECT app_role_at_least('organizer'))
  );

CREATE POLICY application_insert ON application
  FOR INSERT TO app_public
  WITH CHECK (user_id = (SELECT app_current_user_id()));
```

> **Every new table must `ENABLE ROW LEVEL SECURITY` and define its policies in the same
> migration.** Default privileges give `app_public` full `SELECT/INSERT/UPDATE/DELETE` on
> new tables. A table without RLS is readable and writable by *every* signed-in user.
> Grant only the operations the feature needs: no policy means that operation is denied.

Wrap `app_current_user_id()`, `app_current_role()`, and `app_role_at_least()` in `(SELECT …)`
as shown, so Postgres evaluates them once per statement. Gate staff access with
`app_role_at_least('organizer')`, not `app_current_role() = 'organizer'`, so `superadmin`
(ranked above organizer) passes too. Mirror
`migrations/sqls/20260812031828-rls-policies-up.sql`. Write the matching `-down.sql`.

### 3.2 Repository — SQL only

```ts
// server/applications/applications.repository.ts
import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";

/** Row shape of `application`. */
interface ApplicationRow {
  id: string;
  user_id: string;
  status: string;
  essay: string;
  created_at: Date;
}

/**
 * Data access for the applications domain. Internal to this folder — the app layer goes
 * through `applications.service.ts`. RLS scopes every query to the bound user.
 */
export class ApplicationsRepository extends BaseRepository {
  constructor(userId: string) {
    super(userId);
  }

  async findLatest(): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
      (txn) => txn`
        select id, user_id, status, essay, created_at
        from application
        where user_id = ${this.userId}::uuid
        order by created_at desc
        limit 1`
    );
  }

  /** By id. RLS lets organizers read anyone's row, so no user predicate here. */
  async findById(id: string): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
      (txn) => txn`
        select id, user_id, status, essay, created_at
        from application
        where id = ${id}::uuid`
    );
  }

  async insert(essay: string): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
      (txn) => txn`
        insert into application (user_id, essay)
        values (${this.userId}::uuid, ${essay})
        returning id, user_id, status, essay, created_at`
    );
  }
}
```

- Always use the tagged template (`txn\`… ${value}\``). It parameterises values. Never
  build SQL with string concatenation.
- Use `this.transaction((txn) => [q1, q2])` when several statements must commit together.
- Return raw rows or primitives. Deciding what `null` *means* is the service's job.

### 3.3 Service — the rules

```ts
// server/applications/applications.service.ts
import "server-only";

import type { Application } from "@/types/application";
import { ApplicationsRepository } from "./applications.repository";

const MIN_ESSAY_LENGTH = 100;

export type SubmitResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "already_submitted" | "essay_too_short" };

/** Business logic for the applications domain — the entry point the app layer uses. */
export class ApplicationService {
  private readonly repository: ApplicationsRepository;

  constructor(private readonly userId: string) {
    this.repository = new ApplicationsRepository(userId);
  }

  /** The caller's application, or `null` if they have not applied. */
  async getMine(): Promise<Application | null> {
    const row = await this.repository.findLatest();
    return row && toApplication(row);
  }

  /** One application by id, or `null` if it doesn't exist or RLS hides it. */
  async getById(id: string): Promise<Application | null> {
    const row = await this.repository.findById(id);
    return row && toApplication(row);
  }

  async submit(input: { essay: string }): Promise<SubmitResult> {
    const essay = input.essay.trim();
    if (essay.length < MIN_ESSAY_LENGTH) return { ok: false, reason: "essay_too_short" };
    if (await this.repository.findLatest()) return { ok: false, reason: "already_submitted" };

    const row = await this.repository.insert(essay);
    if (!row) throw new Error("Insert returned no row"); // unexpected → 500 + quarantine
    return { ok: true, application: toApplication(row) };
  }
}

function toApplication(row: {
  id: string;
  status: string;
  essay: string;
  created_at: Date;
}): Application {
  return { id: row.id, status: row.status, essay: row.essay, submittedAt: row.created_at };
}
```

```ts
// types/application.ts — shared with the client, so it lives in types/
export interface Application {
  id: string;
  status: string;
  essay: string;
  submittedAt: Date;
}
```

#### Errors: return expected outcomes, throw only unexpected ones

`withRaft` (which `withAuth` applies) turns **any** thrown error into a quarantined **500**.
Throwing `ApiError("…", 400)` still produces a 500. So:

- **Expected outcomes** — not found, invalid input, a business rule said no — are
  **returned**: `null` for "absent", or a discriminated union like `SubmitResult` above.
  The entry point maps them to `RaftResponse.notFound()` / `.badRequest()` / `.forbidden()`.
- **Unexpected failures** — a broken invariant, the database being down — are **thrown**.
  Let them propagate. Don't wrap handlers in `try/catch`.

### 3.4 Route handler — HTTP only

```ts
// app/api/applications/route.ts
import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { ApplicationService } from "@/server/applications/applications.service";

export const GET = withAuth(async (_request, _context, auth) => {
  const application = await new ApplicationService(auth.userId).getMine();
  if (!application) return RaftResponse.notFound("No application yet");
  return RaftResponse.ok(application);
});

export const POST = withAuth(async (request, _context, auth) => {
  const body = await request.json().catch(() => null);
  if (typeof body?.essay !== "string") return RaftResponse.badRequest("essay is required");

  const result = await new ApplicationService(auth.userId).submit({ essay: body.essay });
  if (!result.ok) return RaftResponse.badRequest(result.reason);

  return RaftResponse.json(result.application, 201);
});
```

Dynamic segments, and restricting a route to certain roles:

```ts
// app/api/applications/[id]/route.ts
type Params = { id: string }; // a type alias, not an interface — see lib/auth/guard.ts

export const GET = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { id } = await params; // Next 16: params is a Promise
    const application = await new ApplicationService(auth.userId).getById(id);
    if (!application) return RaftResponse.notFound();
    return RaftResponse.ok(application);
  },
  { roles: ["organizer"] }
);
```

Route rules:

- **Guarded routes use `withAuth`.**
  - A signed-out caller gets 401.
  - An unverified caller gets 403. Opt out with `allowUnverified`.
  - A caller with the wrong role gets 404, which hides that the route exists.
- **Public routes wrap themselves in `withRaft`.** Never export an unwrapped handler.
- **Respond only through `RaftResponse.*`.** `serverError` is async — `await` it.
- **Validate the request shape** (types, required fields) in the route. **Business rules**
  go in the service.
- **Use `auth` from `withAuth`.** Never re-read the session, and never trust a `userId` from
  the body or query string. Services are constructed with `auth.userId`.

### 3.5 Server Components and Server Actions

These use the same services. They authenticate with the redirecting guards instead of
`withAuth`:

```tsx
// app/apply/page.tsx — Server Component
import { requireUser } from "@/lib/auth/guard";
import { ApplicationService } from "@/server/applications/applications.service";

export default async function ApplyPage() {
  const auth = await requireUser(); // redirects to /sign-in or /verify-email
  const application = await new ApplicationService(auth.userId).getMine();
  // render…
}
```

```ts
// app/apply/actions.ts — Server Action, colocated with the route that uses it
"use server";

import { requireUser } from "@/lib/auth/guard";
import { ApplicationService } from "@/server/applications/applications.service";

export async function submitApplication(formData: FormData) {
  const auth = await requireUser();
  const essay = formData.get("essay");
  if (typeof essay !== "string") return { ok: false as const, reason: "essay_required" };
  return new ApplicationService(auth.userId).submit({ essay });
}
```

- Use `requireRole("organizer")` for organizer-only pages. It returns a 404 to everyone
  else. `superadmin` passes every role gate (`hasRole()` in `lib/auth/roles.ts`), so never
  list it alongside `organizer`.
- For "this role or above", use `requireMinRole("volunteer")` (or `withAuth(…, { minRole })`).
  Ranks mirror `app_role.rank`: user < hacker < volunteer < reviewer <
  organizer < superadmin.
- **Reviewers rank above volunteers but only review.** Gate desk tools with `DESK_ROLES`
  (`withAuth(…, { roles: DESK_ROLES })`), never `minRole: "volunteer"`, which lets reviewers in.
  A minimum of volunteer means "is staff", as in the portal layout and `canApply()`.
- **Staff portal pages** (`app/(staff)/staff/*`, `app/(staff)/admin/*`) get an entry in
  `STAFF_NAV` (`lib/staff/nav.ts`) and start with `await requireStaffPage("<href>")`. The
  entry's `minRole` or `roles` drives both the sidebar and the gate. Guard every page, not just the
  layout: a layout check does not stop its pages from rendering.
- Use `getAuthContext()` only for pages that must work for signed-out or unverified users,
  such as `/verify-email`.
- **Prefer Server Components and Server Actions for the app's own pages.** Add an
  `app/api` route when a client component must fetch or mutate after load, or when
  something outside the app calls it.

### 3.6 Client components

Client components never import services. They call an API route through a small typed
fetcher in `lib/api/`:

```ts
// lib/api/applications.ts
import type { Application } from "@/types/application";

export async function fetchMyApplication(): Promise<Application | null> {
  const res = await fetch("/api/applications");
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load application (${res.status})`);
  return res.json();
}
```

---

## 4. Cross-domain work and privileged operations

- **Cross-domain:** a service may construct and call another domain's *service*, never its
  repository. For example, `ApplicationService` may use `new UserService(this.userId)`.
- **Privileged writes** (acting on other users' rows, role changes) are not done with
  `adminSql` — ESLint blocks it in the app layer. Add a `SECURITY DEFINER` function in a
  migration that checks the caller's authority itself, grant `EXECUTE` to `app_public`,
  and call it from a repository. `grant_user_role()` in the rls-policies migration is the
  model.
- **Organizer reads across users** belong in RLS (`OR (SELECT app_role_at_least('organizer'))`),
  not in the app layer.
- **Names and emails** live in `neon_auth."user"`, which only `app_admin` can read (columns
  `id, name, email, "createdAt"`). Reach them through a rank-checking `SECURITY DEFINER`
  function, like the `staff_*` functions in the staff-directory migration.

### 4.1 Application launch and deadline

`clientConfig.launchAt` in `config/client.ts` is a plain constant, not an env var: when
applications open. The rest of the site, sign-up and sign-in
included, is open the whole time.

The deadline is two constants in `config/server.ts`: `applicationsDueAt`, the date applicants see
first, and `applicationsExtendedTo`, which they see once the first has passed and which is the only
cutoff enforced. Both stay out of `config/client.ts` and out of any constant a Client Component
imports, because everything there reaches the browser and would give the extension away early.

`server/applications/applications.rules.ts` turns those dates into a phase (`not_open`, `open`,
`extended`, `closed`) and into the wording to show. Read them per request through
`applicationService.getPhase()` and `applicationService.getDeadlineNotice()`, never at module scope,
or a static render freezes the build-time answer.

| Layer | `not_open` | `open` / `extended` | `closed` |
| --- | --- | --- | --- |
| `ApplicationService` (primary) | Every write (`saveStep`, `submit`, resume upload and attach) returns `not_open`; the routes answer 403 | Writes go through | Every write returns `closed`; the routes answer 403 |
| `app/(portal)/apply/*` step pages | Render `NotOpenScreen` after `requireUser()` | The form | `NotOpenScreen`, or the confirmation for someone who submitted |
| `app/page.tsx` | Shows the countdown instead of the hero | `HeroDeadline` beside "Apply now" | "Applications closed" |
| `PortalShell` | No deadline | `DeadlineLabel`, through the layout's `DeadlineProvider` | "Applications closed" on the welcome and auth pages |

`RefreshAt` refreshes pages left open when the shown deadline passes.

The proxy matcher excludes
`_next/`, `favicon.ico`, and `home/` (static landing-page assets); don't widen it to "any
path with an extension", or a dynamic route like `/api/auth/[...path]` becomes reachable as
`/api/auth/x.json`.

---

### 4.2 File storage

Files live in Neon Object Storage (S3-compatible), not Postgres, so file features don't use
`BaseRepository`. `server/shared/storage.ts` exports `StorageService`, an abstract base
bound to **one bucket** and **one `FilePolicy`** (label, max size, accepted `FileType`s with
their byte signatures). Its methods are all `protected`: presigned uploads and downloads,
server-side `put`, `head`, `list`, batch `delete` / best-effort `discard`, and the policy
checks (`parseDeclaredFile`, `checkStoredFile`, `objectKey`, `isKeyUnder`).

A file feature is a domain service that extends it, takes `userId` in its constructor,
hardcodes its bucket, and exposes only its use cases. `server/resumes/resumes.service.ts` is
the reference:

```ts
export class ResumeService extends StorageService {
  constructor(private readonly userId: string) {
    super("resumes", { label: "resume", maxBytes: RESUME_MAX_BYTES, types: [PDF] });
  }
  // createUpload(input), parseKey(input), isOwnKey(key), verify(key), remove(key)
}
```

- **Keys belong to the service.** Mint them with `objectKey(ownerId, type)` and accept a key
  back from a client only if `isKeyUnder(ownerId, key)`, so nobody can name another
  user's object.
- **Verify what was stored, not what was declared.** A browser upload goes straight to the
  bucket, so call `checkStoredFile` before the database references it, and `discard` it if
  it fails.
- **Which file a row points at is the owning domain's rule.** `ApplicationService` decides
  when a resume may change and calls `ResumeService` for the file work. Routes don't call
  `ResumeService` directly.
- **Adding a feature** (e.g. photos): create the bucket on each Neon branch, then a subclass
  with its own policy (`types: [JPEG, PNG, WEBP]`). The base needs no changes. Credentials
  are the shared `AWS_*` env vars; bucket names are not configuration.

### 4.3 Application review

Staff score applications in `server/review/`. The rubric (criteria, weights, reviews per
application, hold length, flags) is `config/review-rubric.ts`; take the numbers from there.

- **Who reviews:** `REVIEWER_MIN_ROLE` in `lib/auth/roles.ts` and its SQL twin
  `app_can_review()`. Change both together. That is the `reviewer` role and up: reviewers see
  only the review pages, and organizers and superadmins can review too.
- **Reviewing is blind.** `ReviewService` hands reviewers a `ReviewView`, whose fields are
  picked one by one in `review.rules.ts`. Never add a name, email, university, or storage
  key to it. The resume and links stay `null` until the written answers are scored.
- **Applications come from `ApplicationService`** (`getForReview`, `getReviewResumeUrl`,
  `getApplicantNames`), never from the applications repository.
- **Writes go through the `review_*` SQL functions.** `app_public` can't write `review`,
  `review_assignment`, `review_edit`, or `review_recusal`. `review_queue()` holds the
  counting rule (how many reviews an application has and needs); reuse it.
- **Reading everyone's applications is for superadmins** (`/admin/applications/all`): names,
  answers, resumes and drafts, but never scores. `ApplicationService.listAll`, `getById` and
  `getResumeUrl` rely on the page and routes for that gate, because RLS also lets organizers read
  applications for admissions. Never call them for a lower role.
- **Claiming is a POST, never a page render.** `/admin/review` only shows the application the
  reviewer already holds.
- **Concerns:** an application is blocked while a Concern is newer than its
  `concern_resolution`, or once it is disqualified. Only superadmins see the
  Concerns page and settle them. `concern_is_open()` is the blocking rule; don't write it again
  in TypeScript.
- **Scores come from `application_scores()`**, organizers only: raw, adjusted for each
  reviewer's harshness, and what still blocks a decision. Anything that ranks applications
  reads it instead of averaging reviews itself.
- **`ReviewStatsService`** feeds the stats page with grouped rows, never whole reviews. Its
  highlight limits are `monitoring` in the rubric.
- **Practice comes first.** Reviewers score the made-up applications in
  `config/practice-applications.ts` before `review_claim_next()` hands them a real one.
  `practice` in the rubric turns that off or starts everyone over. `PracticeService` keeps
  the scores in `practice_review`; never read that table for anything about real applications.

### 4.4 Admissions

`server/admissions/` turns scores into offer rounds (`/admin/admissions`). A round is a draft:
nothing decides or sends anything yet.

- **Organizers read, superadmins write.** RLS on `decision_round` and
  `decision_round_override` enforces it, and only drafts can change. There is one draft per
  kind at a time.
- **`application_ranking()` ranks; `decision_round_list()` picks.** Who is in a round is
  decided only there. Never work it out again in TypeScript, and freeze its rows when sending.
- **`app_public` can't change a round's `status`.** Sending needs its own `SECURITY DEFINER`
  function.
- **Names show here, unlike in review.** `getApplication()` returns nothing until an
  application is fully reviewed, so nobody reads other scores before giving their own.
- **Organizers set the number of offers.** Never suggest or calculate it.
- **Only superadmins download the ranking CSV** (`exportRanking()`, guarded by the route). It has
  names, emails and the draft round, but never answers, resume links or reviewer names.

---

## 5. Self-check before you finish

1. New tables: RLS is enabled, a policy exists for each operation used, and the
   `-down.sql` is written.
2. Repositories extend `BaseRepository`, start with `import "server-only"`, use only tagged
   templates, and hold no business rules.
3. Services take `userId` in the constructor, keep their repository `private`, and only
   touch other domains through their services.
4. Expected outcomes are returned (`null` / result unions) and mapped to 4xx; nothing
   throws for a 4xx.
5. Every route is wrapped in `withAuth` or `withRaft` and responds only via
   `RaftResponse.*`.
6. Route `params` use a `type` alias and are `await`ed.
7. `pnpm lint` passes. The restricted-import rule catches layer violations.
8. New admin routes and staff pages are listed, with who may use them, in
   `tests/access/routes.test.ts` or `pages.test.ts`; `pnpm test` fails until they are. New
   policies and `SECURITY DEFINER` functions get a case in `tests/access/database.test.ts`,
   which runs every migration on an in-memory Postgres (PGlite) and queries it as each role.
