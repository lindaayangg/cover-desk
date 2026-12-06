# Cover Desk

**Live URL:** https://cover-desk-livid.vercel.app

Cover Desk finds cover for staff absences in a hospital imaging department. It's built for one person: the manager of the Imaging Department at Markham Stouffville Hospital in my hometown.

## The problem

The manager assigns shifts by hand on an external software and export the schedule view to a spreadsheet to share with the staff. The software has a lot of gaps: when someone is out, she has to work out which shifts are now uncovered, then run through about 60 people in her head: who is qualified for that station, who has had enough rest, how many hours each person already has, and who would push the department into overtime. Then she matches people to shifts. Once, six people were out on the same day and it overwhelmed her.

The scheduling app and spreadsheet show her the schedule, neither provides an easy way to help her decide who should fill a gap, and many departments can't operate without cover. Here's an example [schedule](https://docs.google.com/spreadsheets/d/1zczu0WygUDHVbmYkDiAMhvNlhmLJ8o6zIn2PdzQOCDA/edit?usp=sharing) in the format the department uses. (I changed the staff names and some of the codes, but the layout and shifts mirror the real one.)

My best friend is a radiology technician in the department and told me about this. I wanted to use technology to help in healthcare in some way, even a small one.

## How it works

Cover Desk takes that mental checklist off the manager: it finds the uncovered shifts, checks who can cover each one, and ranks the options. Nothing is persisted until the manager approves.

1. The schedule is a two-week pay period (Saturday to Friday) as a grid of people by day, with a row
   for open shifts that nobody is on.
2. Click a cell to plan a change: add leave (pick the type and the last day away), take someone off a
   shift, assign a shift, or remove a shift that isn't needed. Changes are collected in a **plan**.
   Nothing is saved yet.
3. Every shift the plan leaves uncovered becomes a **gap**, with a list of who can cover it, best match
   first, and the reason behind any warning. People who can't cover are listed separately, with reasons.
   Each gap is ranked as if the earlier picks were already made, so the picks take each other into
   account and nobody is double-booked.
4. Pick cover for each gap, then press **Approve**.
5. The server replays the whole plan against the saved schedule and re-checks every step. Only then is
   it saved, in one transaction, along with a log entry.

## Key decisions

- **Code decides who can cover, not AI, and every answer shows its reason.** Eligibility and overtime
  are plain-data rules run by a small engine, so one can read why a person was
  ranked where they were. Under time pressure the manager needs an answer they can check, and an
  occasionally wrong suggestion from a model is worse than none. Hard rules block (on leave,
  overlapping shift, under 8 hours of rest, no record for the station); softer ones need the manager's
  approval (excluded from the station, a student). Overtime ranks someone lower instead of ruling them out.
- **Nothing is saved until the manager approves, and the server never trusts the browser.** A change
  is an operation in a plan (add leave, assign a shift, and so on). The browser previews the plan; on
  approval the server replays the whole plan on the saved schedule, re-checks every step, and writes
  it with a log entry in one transaction.
- **Picks account for each other.** Each gap is ranked as if the earlier picks had been made, so the
  plan can't double-book someone or tip them into overtime without showing it. It is a simple greedy
  pass, easy to explain and check; it doesn't search for the best assignment across all gaps.

## How it uses Vercel

- **Next.js** (App Router) for the UI and the API route handlers, deployed as Vercel Functions.
- **Neon Postgres** from the Vercel Marketplace, queried with Drizzle ORM.

| Part                           | Where                                  |
| ------------------------------ | -------------------------------------- |
| UI                             | `src/app`, `src/components`            |
| API                            | `src/app/api`                          |
| Schedule and plan logic (pure) | `src/domain`                           |
| Rules and ranking (pure)       | `src/policy`                           |
| Database and services          | `src/server`, migrations in `drizzle/` |

## What I cut

- **Importing the schedule.** Ideally the schedule would flow in from the department's scheduling
  software. Here it is seeded.
- **Existing vacation requests.** Ideally staff submits vacation requests somewhere and data would flow in automatically. When new schedules are getting planned, those should be taken into account. We are not handling that here.
- **Schedule generation.** Schedules are built based on a rotation in real life, we are not generating new schedules here. They are seed data. 
- **AI to turn requests into plans.** Typing "Priya is out Monday to Wednesday" and having it become
  the changes, with no clicking. It would fit as a
  translator in front of the plan, reviewed before anything is added. I kept it out due to the given timeframe.
- **Editing rules and policy.** The rules and their thresholds live in code, with no screen to change
  them.
- **Tracking external staff.** When nobody internal can cover, the manager reaches out to staff at other
  hospitals. Cover Desk doesn't model them.
- **Accounts and roles.** It is built for one person, so there is no login, and the audit log records
  what was approved but not who approved it. The direct leave and shift routes are unauthenticated and
  not used by the UI; they should be removed or protected before real use.
