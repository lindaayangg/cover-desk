# Cover Desk

Hospital scheduling tool for a manager in the **imaging department** (radiology: X-ray, CT, MRI, ultrasound, etc.). When staff are out, the manager uses Cover Desk to quickly find who can cover the shift.

## Status
Empty skeleton. Only a placeholder home page exists. No data model, auth, or database yet.

## Stack
- Next.js (App Router) + TypeScript, deployed on Vercel
- No database or auth chosen yet. Ask before adding one (Vercel Marketplace options such as Neon Postgres are candidates).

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
- **Worktrees:** when creating a git worktree, add it to the `folders` list in `cover-desk.code-workspace` (`{ "name": "worktree: <name>", "path": ".claude/worktrees/<name>" }`) so it shows in the VS Code sidebar. Remove the entry when the worktree is deleted.

## Layout
- `app/` — routes, layout, pages
