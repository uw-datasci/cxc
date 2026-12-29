# Next.js template

This is a Next.js template with shadcn/ui.

## Installing dependencies

This app depends on `@uw-datasci/raft`, published to **GitHub Packages** rather than
npm. `.npmrc` routes the `@uw-datasci` scope there, but the token is not checked in, so
`pnpm install` will fail with a `401` until you export one:

```bash
export NODE_AUTH_TOKEN=<a GitHub PAT with the read:packages scope>
pnpm install
```

Put the export in your shell profile so it persists. CI supplies the token on its own,
via `actions/setup-node` in `nexus-workflows`.

## Secrets

Copy `.env.example` to `.env` and fill in an Infisical machine identity
(`INFISICAL_CLIENT_ID` / `INFISICAL_CLIENT_SECRET`), or leave those blank to log in as
yourself. `APP_NAME` is the Infisical folder to read from (`cxc`).

`pnpm dev` and `pnpm check` inject secrets at runtime with `infisical run`
(`scripts/with-secrets.js`), so they are never written to disk. If you still have a
`.env.local` from the old `pnpm pull-secrets`, delete it.

## Git hooks

`pnpm install` sets up [husky](https://typicode.github.io/husky/) hooks that mirror the CI
Quality Gate, so problems surface before a PR does:

| Hook       | Runs                                                                                                                                                           | Time          |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| pre-commit | `lint-staged` (prettier `--write` on staged files, plus `eslint --fix` on staged `.ts`/`.tsx`, re-staged automatically), then `pnpm typecheck` and `pnpm test` | a few seconds |
| pre-push   | `pnpm check`: prettier `--check`, lint, typecheck, tests, then `pnpm build:local` (with secrets injected from Infisical)                                       | ~15–30s       |

Run `pnpm check` yourself at any time, and `pnpm format` to format the whole repo. Skip a hook
once with `git commit --no-verify` or `git push --no-verify` (CI still runs the same checks).
Don't run `pnpm ci`: that's pnpm's built-in clean install, and it deletes `node_modules`.

`pnpm build:local` builds with secrets injected from Infisical; plain `pnpm build` is what CI
and Vercel run, with their own environment, so it fails locally on missing secrets.

**GitHub Desktop / VS Code Source Control.** The hooks run there too. On macOS, GUI apps don't
load your shell profile, so if Node or pnpm comes from nvm, fnm, or `PNPM_HOME`, the hook fails
with "pnpm not found on PATH". Husky sources `~/.config/husky/init.sh` before every hook, so
put your PATH setup there once:

```sh
# ~/.config/husky/init.sh — pick what matches your setup
export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
export PNPM_HOME="$HOME/Library/pnpm"; export PATH="$PNPM_HOME:$PATH"
```

**Windows.** Hooks run through Git for Windows' `sh`, which GitHub Desktop bundles too.
`.gitattributes` keeps `.husky/` files on LF line endings, because CRLF breaks `sh`.

## Server & API architecture

Server code is organized by domain. Every request follows the same path:

```
app/api/**/route.ts · Server Action · Server Component    (auth: withAuth / requireUser)
  → server/{domain}/{domain}.service.ts                   (business rules)
    → server/{domain}/{domain}.repository.ts              (SQL, extends BaseRepository)
      → Postgres with Row-Level Security
```

- `.github/context/server-architecture.md` — the end-to-end guide, with a worked example of
  adding a domain (migration + RLS, repository, service, route, Server Action)
- `server/README.md` — the folder spec and RLS rationale
- `.github/context/raft-reference.md` — the Raft SDK that every route handler goes through
- `server/users/` and `app/api/me/route.ts` — the working reference implementation

## Design system

Colours, fonts, and the header scale come from the CxC W27 Figma file and live as tokens in
`app/globals.css`. The guide to using them is `.github/context/design-system.md`: which token
fits each role, contrast rules, typography, patterns, and do/don'ts.

## Working with AI agents

Every major coding agent picks up the design and server rules automatically:

| Tool           | Reads                                                                                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code    | `CLAUDE.md`, which imports `AGENTS.md`                                                                                                                |
| Codex          | `AGENTS.md`                                                                                                                                           |
| Cursor         | `AGENTS.md`, plus the rules in `.cursor/rules/`, auto-attached by file: `design-system.mdc` for UI, `server-architecture.mdc` for API and server code |
| GitHub Copilot | `.github/copilot-instructions.md` (and `AGENTS.md` in agent mode)                                                                                     |

Each of those files carries short cheat sheets and points the agent to the full guides in
`.github/context/`. For anything bigger than a small tweak, name the guide in your prompt.

**UI**

> Build `app/sponsors/page.tsx` following `.github/context/design-system.md`. Use a numbered
> section bar, then a grid of `bg-card` logo tiles grouped by tier. Use only
> `@/components/ui` and semantic tokens, and run the self-check in §7.1 when done.

> Restyle `components/auth/SignInForm.tsx` to match `.github/context/design-system.md`:
> mono labels, square inputs, one primary CTA. Don't change behaviour.

**From Figma** (with the Figma MCP):

> Implement this Figma frame: <url>. Map every colour, font, and size onto the tokens in
> `.github/context/design-system.md`. No hex values, no `text-[Npx]`, and reuse
> `@/components/ui`.

**Server / API**

> Add a `teams` domain following `.github/context/server-architecture.md`: a migration with
> RLS (members read their own team, organizers read all), `TeamsRepository`, `TeamService`,
> and `GET`/`POST` `app/api/teams/route.ts` guarded with `withAuth`. Run the self-check in §5.

**Keep the docs in sync.** The canonical guides are `.github/context/design-system.md` and
`.github/context/server-architecture.md`. When either system changes, update the guide and
the cheat sheets in `AGENTS.md`, `.github/copilot-instructions.md`, and `.cursor/rules/*.mdc`
together — and `app/globals.css` for design changes.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
