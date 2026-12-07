# Cover Desk

**Live URL:** https://cover-desk-livid.vercel.app

**Password:** the live site is password protected. Please enter the password attached in the email!

Cover Desk finds cover for staff absences in a hospital imaging department. It's built for one person: the manager of the Imaging Department at Markham Stouffville Hospital in my hometown.

## The problem

The manager assigns shifts by hand on an external software and export the schedule view to a spreadsheet to share with the staff. The software has a lot of gaps: when someone is out, she has to work out which shifts are now uncovered, then run through about 60 people in her head: who is qualified for that station, who has had enough rest, how many hours each person already has, and who would push the department into overtime. Then she matches people to shifts. Once, six people were out on the same day and it overwhelmed her.

The scheduling app and spreadsheet show her the schedule, neither provides an easy way to help her decide who should fill a gap, and many departments can't operate without cover. Here's an example [schedule](https://docs.google.com/spreadsheets/d/1zczu0WygUDHVbmYkDiAMhvNlhmLJ8o6zIn2PdzQOCDA/edit?usp=sharing) in the format the department uses. (I changed the staff names and some of the codes, but the layout and shifts mirror the real one.)

My best friend is a radiology technician in the department and told me about this. I wanted to use technology to help in healthcare in some way, even a small one.

## How it works

Cover Desk takes that mental checklist off the manager: it finds the uncovered shifts, checks who can cover each one, and ranks the options. Nothing is persisted until the manager approves.

1. The schedule is a two-week pay period (Saturday to Friday) as a grid of people by day, grouped by
   employment type, with each person's qualified stations under their name and a row for open shifts
   that nobody is on.
2. Click a cell to plan a change: add or remove leave (pick the type and the last day away),
   unassign someone from a shift, or assign one. Changes are collected in a **plan**. Nothing is saved
   yet.
3. Every shift the plan leaves uncovered becomes a **gap**, with a ranked list of who can cover it and
   the reason behind any warning. People who can't cover are listed separately, with reasons. A shift
   that isn't needed after all can be deleted from its gap.
4. Pick cover for each gap, then press **Approve**.
5. The server replays the whole plan against the saved schedule and re-checks every step. Only then is
   it saved, in one transaction, along with a log entry.

## How ranking works

Gaps are listed by date, then by how important the station is (CT, main and portable X-ray come
first, since the OR depends on portable), then by how few people can cover them.

For each gap, two people are compared on one line at a time, and the first line where they differ
decides:

1. Qualified before excluded from the station
2. No approval needed before needs approval
3. Regular time before overtime
4. Free to use before being the only cover for another gap
5. Fewer hours that week (counted in 8-hour blocks)
6. Full-time, part-time, casual, then student
7. Fewer shifts this pay period, and finally name

The order is a list in [`src/policy/rules/ranking.ts`](src/policy/rules/ranking.ts), so changing
priorities means moving a line. Station priority is a column on the station.

## Key decisions

- **Code decides who can cover, not AI, and every answer shows its reason.** Eligibility, overtime
  and ranking are plain-data rules run by small engines, so one can read why a person was ranked
  where they were. Under time pressure the manager needs an answer they can check, and an
  occasionally wrong suggestion from a model is worse than none. Hard rules block (on leave,
  overlapping shift, under 8 hours of rest, no record for the station); softer ones need the manager's
  approval (excluded from the station, a student). Overtime ranks someone lower instead of ruling them out.
- **Nothing is saved until the manager approves, and the server never trusts the browser.** A change
  is an operation in a plan (add leave, assign a shift, and so on). The browser previews the plan; on
  approval the server replays the whole plan on the saved schedule, re-checks every step, and writes
  it with a log entry in one transaction.
- **Selections account for each other.** Each gap is ranked as if the other selections had been made, so the
  plan can't double-book someone or tip them into overtime without showing it. Gaps are still filled
  one at a time: the app warns when someone is the only cover for another gap, but it doesn't search
  for the best assignment across all of them.

## How it uses Vercel

- **Next.js** (App Router) for the UI and the API route handlers, deployed as Vercel Functions.
- **Neon Postgres** from the Vercel Marketplace, queried with Drizzle ORM.

| Part                                       | Where                                  |
| ------------------------------------------ | -------------------------------------- |
| UI                                         | `src/app`, `src/components`            |
| API                                        | `src/app/api`                          |
| Gaps, plan and candidate ranking (pure)    | `src/domain`                           |
| Rules, facts and the engines that run them | `src/policy`                           |
| Database and services                      | `src/server`, migrations in `drizzle/` |

## What I cut

- **Importing the schedule.** Ideally the schedule would flow in from the department's scheduling
  software. Here it is seeded.
- **Existing vacation requests.** Ideally staff submits vacation requests somewhere and data would flow in automatically. When new schedules are getting planned, those should be taken into account. We are not handling that here. The vision is to have this app replace the current scheduling app and vacation requests would be handled here as well.
- **Schedule generation.** Schedules are built based on a rotation in real life, we are not generating new schedules here. They are seed data.
- **AI to turn requests into plans.** Typing "Priya is out Monday to Wednesday" and having it become
  the changes, with no clicking. It would fit as a
  translator in front of the plan, reviewed before anything is added. I kept it out due to the given timeframe.
- **Editing rules and policy.** The rules and their thresholds live in code, with no screen to change
  them.
- **Moving staff between stations.** When nobody is free, the manager can move someone from a less
  important station to a more important one. The app doesn't suggest those moves yet.
- **Tracking external staff.** When nobody internal can cover, the manager reaches out to staff at other
  hospitals. Cover Desk doesn't model them.
- **Accounts and roles.** It is built for one person, so sign-in is a single shared password
  (`APP_PASSWORD`), and the audit log records what was approved but not who approved it.
