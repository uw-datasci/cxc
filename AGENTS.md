# AGENTS.md

CxC — UWaterloo Data Science Club's data science competition site.
Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · shadcn/ui
(`radix-vega` style) · pnpm. Path alias `@/*` maps to the repo root (there is no `src/`).

Commands: `pnpm dev`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm ui:add <component>`,
`pnpm test` (Vitest, `*.test.ts` next to the code; role access tests in `tests/access/`),
`pnpm check` (lint + typecheck + test + build, mirroring CI). Git hooks (husky): pre-commit runs
lint-staged (prettier + eslint --fix on staged files), typecheck and tests; pre-push runs `pnpm check`.

## Building UI

**Before creating or editing any page, component, or style, read
[`.github/context/design-system.md`](.github/context/design-system.md).**
It is the canonical guide to the CxC design system. The values live in `app/globals.css`.

### Design system cheat sheet

1. **One light theme.** No dark mode and no `dark:` variants.
2. **Semantic tokens first:**
   - `bg-background` (GREY) for the page
   - `bg-card` (SMOKE) for raised surfaces
   - `text-foreground` (BLACK) for text
   - `text-muted-foreground` (MID GREY) for captions
   - `border-border` (GRID GREY) for every line
3. **`primary` is BLUE.** Use it for _the_ main CTA of a view, section bars, active states,
   links, and accent headings, with `text-primary-foreground` (SMOKE) on top. Hover and
   pressed states use `bg-dark-blue`.
4. **`secondary`, `muted`, and `accent` are SEMI GREY** — secondary buttons, subtle fills,
   hover backgrounds. `destructive` is for errors only.
5. **Brand utilities** — only when no semantic token fits: `dark-blue` for hover, `navy` for
   deep emphasis, `dark-grey` for dark panels. `black` is `#101010`.
6. **Never** use hex/rgb literals, arbitrary colours (`bg-[#…]`), Tailwind's default palette
   (`gray-*`, `blue-*`, `white`, …), gradients, or coloured shadows.
7. **Contrast:** light text only on BLUE, DARK BLUE, NAVY, DARK GREY, or BLACK. BLUE or MID
   GREY text on GREY is for large or non-essential text only.
8. **Fonts:**
   - `font-sans` is Alte Haas Grotesk (the default; headings and body). It has only
     `font-normal` and `font-bold`, so never `font-medium` or `font-semibold`.
   - `font-mono` is Atkinson Hyperlegible Mono (weights 200–800), for nav, buttons, labels,
     meta text, and data.
9. **Mono labels:** `font-mono uppercase tracking-widest`. **Section titles:**
   `font-bold uppercase`.
10. **Header scale:** `text-header-main` 36 / `text-header-sub` 20 / `text-header-small` 18 /
    `text-header-tiny` 16. `h1`–`h4` apply these by default, so use semantic heading tags.
11. **Square corners** (`--radius: 0`). No `rounded-full` or arbitrary radii except true
    circles. Avatars are square.
12. **Borders, not shadows.** `shadow-xs` at most. **Motion** uses the `animate-*` tokens in
    `globals.css` and always pairs with `motion-reduce:` (guide §4.1).
13. **Reuse `@/components/ui`** (Button, Card, Input, Label) before writing markup. Add
    primitives with `pnpm ui:add <name>`.
14. **Icons are Phosphor:** `@phosphor-icons/react`, with `/dist/ssr` in server components,
    and the `*Icon` names. Not Lucide.
15. **Merge classes with `cn()`** from `@/lib/utils`. Never import fonts outside
    `app/layout.tsx`.

Run the self-check at the end of the design guide (§7.1) before finishing any UI task.

## Server code and APIs

**Before adding API routes, Server Actions, services, repositories, or tables, read
[`.github/context/server-architecture.md`](.github/context/server-architecture.md).**
It walks through adding a domain end to end. The `users` domain (`server/users/`) and
`app/api/me/route.ts` are the working reference.

### Server cheat sheet

1. **Request path:** entry point (`app/api/**/route.ts`, Server Action, or Server Component)
   → `server/{domain}/{domain}.service.ts` → `server/{domain}/{domain}.repository.ts` →
   Postgres with RLS. Never skip a layer.
2. **Organize by domain, not by layer:** `server/applications/` holds both the service and
   the repository. `server/shared/` is only for infrastructure.
3. **The app layer imports services only.** Repositories are internal to their domain
   folder. ESLint blocks `@/server/*/*.repository` and `@/config/db` outside `server/`.
4. **Services** (`{Entity}Service`, e.g. `UserService`):
   - take `userId` in the constructor and construct a `private` repository
   - own validation, business rules, and fallbacks
   - reach other domains only through their services
   - file storage services extend `StorageService` (`server/shared/storage.ts`) with their
     bucket and `FilePolicy` instead of holding a repository (e.g. `ResumeService`)
5. **Repositories** (`{Domain}Repository`, e.g. `UsersRepository`):
   - extend `BaseRepository` and use `this.query`, `this.queryOne`, and `this.transaction`
     with tagged templates only
   - contain no business rules
   - start with `import "server-only"`, like services
6. **Route handlers:**
   - guarded routes use `withAuth(handler, { roles })` from `@/lib/auth/guard`
   - public routes use `withRaft`
   - respond only with `RaftResponse.*`; no hand-built `NextResponse` and no `try/catch`
7. **Expected outcomes are returned, not thrown.** Services return `null` or a
   discriminated result union, and the route maps it to
   `RaftResponse.notFound()` / `.badRequest()`. Anything thrown becomes a quarantined 500.
8. **Identity always comes from `auth.userId`** (from `withAuth` / `requireUser()`), never
   from the request body or query string.
9. **Route `params` are a `Promise`:** `await` them, and type them with a `type` alias, not
   an `interface`.
10. **Server Components and Actions:** `requireUser()`, `requireRole("organizer")` or
    `requireMinRole("volunteer")`, then a service. Staff portal pages call
    `requireStaffPage(href)` (entry in `lib/staff/nav.ts`). Client components call `app/api`
    routes through fetchers in `lib/api/`.
11. **Every new table enables RLS and defines its policies in the same migration**
    (`pnpm migrate:create <name>`). New tables default to full DML for `app_public`.
12. **Privileged writes** use a `SECURITY DEFINER` function (model: `grant_user_role()`),
    never `adminSql`.
13. **Application dates:** applications open at `clientConfig.launchAt` (`config/client.ts`) and close at
    `serverConfig.applicationsExtendedTo` (`config/server.ts`); `applicationsDueAt` is only the date shown first.
    Ask `applicationService.getPhase()` per request, never at module scope. `ApplicationService` refuses writes
    outside that window (`not_open` / `closed`, a 403), and the apply step pages show `NotOpenScreen`. Never put the
    extended date or its wording in client code: the UI gets `getDeadlineNotice()`. Sign-up and sign-in are
    always open (guide §4.1).
14. **Application review:** `ReviewService` (`server/review/`) returns only the blinded `ReviewView`;
    never add identifying fields to it. The rubric lives in `config/review-rubric.ts`, and review
    writes go through the `review_*` SQL functions (guide §4.3). The `reviewer` role only reviews:
    gate desk tools with `DESK_ROLES`, not `minRole: "volunteer"`. Only superadmins read whole
    applications with names (`/admin/applications/all`).
15. **Admissions:** offer rounds live in `server/admissions/`. Superadmins edit drafts, organizers
    only read, and `decision_round_list()` in SQL is the only place that decides who is in a
    round (guide §4.4).

Run the self-check at the end of the server guide (§5) before finishing any server task.

## Other references

- Raft SDK details: `.github/context/raft-reference.md`.
- Server folder spec and RLS rationale: `server/README.md`.
- File organization and component templates: `.github/copilot-instructions.md`.

## Keeping agent docs in sync

The canonical guides are `.github/context/design-system.md` and
`.github/context/server-architecture.md`. Their cheat sheets are repeated in
`.github/copilot-instructions.md`, `.cursor/rules/design-system.mdc`, and
`.cursor/rules/server-architecture.mdc`. When either system changes, update the guide and
every cheat sheet together — and for the design system, `app/globals.css` too.
`CLAUDE.md` just imports this file.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
