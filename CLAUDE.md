# Cover Desk

Hospital scheduling tool for one user: the scheduling manager of an **imaging department** (X-ray, CT, mammography, etc.; ~60 staff). When someone is absent it finds the uncovered shifts, works out who can cover them under the department's rules, ranks the options (regular time before overtime), and she approves. Nothing changes until she approves, and every applied change is logged.

## Why this exists

The manager builds the schedule entirely by hand. On a bad day several people are out at once, and for each gap she has to work out in her head who is qualified, who is available, and how many hours each person has already worked, all within the hospital's budget. Departments like imaging can't run without cover, so this is stressful and time-critical. Cover Desk takes that mental checklist off her: it does the checking and ranking, and she makes the final call. Design for someone under pressure who needs to trust the answer.

## Status

Skeleton with a database connection. Placeholder home page, `/api/health`, and a draft schema (not yet applied to the database). A single shared password protects the app.

## Stack

- Next.js (App Router) + TypeScript, deployed on Vercel
- Neon Postgres (Vercel Marketplace, Free plan) via `@neondatabase/serverless` + Drizzle ORM. Env vars are injected by Vercel; pull locally with `vercel env pull .env.local`.
- Auth is one password (`APP_PASSWORD`) and a browser-session cookie, gated in `src/proxy.ts`. No accounts. Ask before changing it.

## Database

- Use `getDb()` from `@/server/db` (lazy, so `next build` works without env vars). Don't wrap the client in a `Proxy`.
- App uses `DATABASE_URL` (pooled). Migrations use `DATABASE_URL_UNPOOLED` (see `drizzle.config.ts`).
- Schema lives in `src/server/db/schema.ts`, snake_case columns. It is a draft until the data model is agreed with the user.
- Drizzle Kit doesn't auto-load `.env.local`: `npx dotenv -e .env.local -- npx drizzle-kit push` (install `dotenv-cli` first).
- Neon Free is not HIPAA-covered: fake data only until the user confirms compliance.
- `GET /api/health` runs `select 1` to verify the connection.

## Commands

- `npm run dev` — local dev server
- `npm run build` — production build (what Vercel runs)
- `npm run lint` — typecheck (`tsc --noEmit`)
- `npm test` — tests
- Before every commit, both must pass: `npx tsc --noEmit --noUnusedLocals --noUnusedParameters --incremental false` and `npm test`

## Principles

- Code decides validity and cost. Rules are plain data in `src/policy`, evaluated by a small engine.
- Every operation is replayed on the server again at approval time; never trust the browser.
- Nothing changes until the manager approves. Every applied change is logged.

## Domain notes (to be refined with the user)

- Users: imaging department manager (sole user). Staff are not users.
- Core question the app answers: "Someone is out for shift X. Who is qualified, available, and allowed to cover it?"
- Likely factors: modality certifications/competencies (CT, MRI, US, etc.), existing schedule, hours worked / overtime limits, budget (regular time before overtime), rest-period rules, on-call status, part-time vs. full-time, float pool.
- Do not assume these rules. Confirm with the user before encoding any scheduling or labor rule.

## Working rules

- One layer per task, small commits. Each commit typechecks and passes tests.
- Write tests next to the code, using small synthetic fixtures.
- No dead code, no unused exports, no comments that restate the code; comment only the "why".
- Do not commit, push or write to the database unless the user says so. Ask before any destructive action.
- **Worktrees:** when creating a git worktree, add it to the `folders` list in the user's local `cover-desk.code-workspace` (`{ "name": "worktree: <name>", "path": "<absolute path to the worktree>" }`) so it shows in the VS Code sidebar. Remove the entry when the worktree is deleted. The workspace file is gitignored (it holds machine-specific paths), so don't commit it.
- Relief was a different project, forget about it entirely.

## Conventions

- **Privacy:** This is a hospital context. Never use real patient data. Staff data is personal and private: never send it to outside services. Use obviously fake seed data, and never commit real names, phone numbers, or schedules.
- Keep it simple and fast to use: the manager is often resolving a gap under time pressure, so favor few clicks and clear ranked suggestions.
- Prefer server components and route handlers; add client components only when interactivity needs them.
- Keep secrets in environment variables (Vercel project settings / `.env.local`), never in the repo.
- Small, focused commits.
- **Naming:** functions start with a verb that says what they return: `parseX` (untrusted input to typed), `computeX` (pure derivation), `findX` (lookup, may be absent), `checkX` (validation), `isX` (predicate), `buildX`, `applyX`, `loadX`/`getX` (reads), `insertX`/`deleteX` (database writes). No `xFor`, `xWith`, `xOf` suffix names, and no bare nouns as functions.

## Layout

- `src/app/` — routes, layout, pages; API route handlers stay thin (parse, call, map to status codes)
- `src/server/db/` — database client, schema, seed, and one query file per feature (`shift.ts`, `leave.ts`, `schedule.ts`). Server-only.
- `src/server/services/` — one file per feature: input validation and business logic that composes queries (`parseShift`, `parseLeave`, `getSchedule`)
- `src/domain/` — business logic over the core entities: `time/` (shift intervals, pay periods), `plan/` (building and checking a plan), `cover/` (gaps, ranking cover); pure, no I/O, runs in browser and server
- `src/lib/` — generic pure helpers (dates, ids)
- `src/types/` — types shared by server and browser (e.g. `Schedule`)
- `src/policy/` — scheduling rules as plain data (`rules/`), the engines that run them (`engine/`) and the facts they ask about; pure, runs in the browser and again on the server at approval
- `drizzle/` — generated migrations; `data/` — fake seed data
- `src/components/` — UI, with its view-model helpers beside it (e.g. `format.ts`, `cells.ts`)
- Add `src/hooks/` and `src/server/actions/` when the first one is needed, not before.
