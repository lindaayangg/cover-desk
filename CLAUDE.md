# Cover Desk

Hospital scheduling tool for a manager in the **imaging department** (radiology: X-ray, CT, MRI, ultrasound, etc.). When staff are out, the manager uses Cover Desk to quickly find who can cover the shift.

## Status
Skeleton with a database connection. Placeholder home page, `/api/health`, and an empty schema. No data model or auth yet.

## Stack
- Next.js (App Router) + TypeScript, deployed on Vercel
- Neon Postgres (Vercel Marketplace, Free plan) via `@neondatabase/serverless` + Drizzle ORM. Env vars are injected by Vercel; pull locally with `vercel env pull .env.local`.
- No auth chosen yet. Ask before adding it.

## Database
- Use `getDb()` from `lib/db` (lazy, so `next build` works without env vars). Don't wrap the client in a `Proxy`.
- App uses `DATABASE_URL` (pooled). Migrations use `DATABASE_URL_UNPOOLED` (see `drizzle.config.ts`).
- Schema lives in `lib/db/schema.ts`. It is empty until the data model is agreed with the user.
- Drizzle Kit doesn't auto-load `.env.local`: `npx dotenv -e .env.local -- npx drizzle-kit push` (install `dotenv-cli` first).
- Neon Free is not HIPAA-covered: fake data only until the user confirms compliance.
- `GET /api/health` runs `select 1` to verify the connection.

## Commands
- `npm run dev` — local dev server
- `npm run build` — production build (what Vercel runs)
- `npm run lint` — typecheck (`tsc --noEmit`)

## Domain notes (to be refined with the user)
- Users: imaging department manager (primary). Staff are likely not users at first.
- Core question the app answers: "Someone is out for shift X. Who is qualified, available, and allowed to cover it?"
- Likely factors: modality certifications/competencies (CT, MRI, US, etc.), existing schedule, hours worked / overtime limits, rest-period rules, on-call status, part-time vs. full-time, float pool.
- Do not assume these rules. Confirm with the user before encoding any scheduling or labor rule.

## Conventions
- **Privacy:** This is a hospital context. Never use real patient data. Staff data is still personal. Use obviously fake seed data, and never commit real names, phone numbers, or schedules.
- Keep it simple and fast to use: the manager is often resolving a gap under time pressure, so favor few clicks and clear ranked suggestions.
- Prefer server components and route handlers; add client components only when interactivity needs them.
- Keep secrets in environment variables (Vercel project settings / `.env.local`), never in the repo.
- Small, focused commits.
- **Worktrees:** when creating a git worktree, add it to the `folders` list in the user's local `cover-desk.code-workspace` (`{ "name": "worktree: <name>", "path": "<absolute path to the worktree>" }`) so it shows in the VS Code sidebar. Remove the entry when the worktree is deleted. The workspace file is gitignored (it holds machine-specific paths), so don't commit it.

## Layout
- `app/` — routes, layout, pages
- `lib/db/` — database client and schema
