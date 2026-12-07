/**
 * Development tooling, not part of the app: it only fills the database with
 * fake data from JSON files. Nothing in the app imports it, and `--reset`
 * erases everything first, including the approval log.
 *
 * By default it loads data/seed.json (the real two-week schedule, with fake
 * names) followed by data/demo-period.json repeated for the periods after it.
 */
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { addDays } from "../../lib/dates";
import { getDb } from "./index";
import {
  leave,
  shift,
  shiftType,
  staff,
  staffStation,
  station,
} from "./schema";

type Insert<T extends { $inferInsert: object }> = T["$inferInsert"];

type Seed = {
  stations: {
    code: string;
    open_days: Insert<typeof station>["openDays"];
    priority: number;
  }[];
  shift_types: {
    code: string;
    station_code: string;
    day_type: Insert<typeof shiftType>["dayType"];
    start_time: string;
    length_minutes: number;
    breaks: { start: string; length_minutes: number }[];
  }[];
  staff: {
    ref: string;
    name: string;
    employment_type: Insert<typeof staff>["employmentType"] | null;
  }[];
  staff_station: {
    staff_ref: string;
    station_code: string;
    status: Insert<typeof staffStation>["status"];
  }[];
  // A null staff_ref is an open shift.
  shifts: {
    staff_ref: string | null;
    shift_type_code: string;
    start_date: string;
  }[];
  leave: {
    staff_ref: string;
    type: Insert<typeof leave>["type"];
    start_date: string;
    end_date: string;
  }[];
};

// One two-week period of demo data, laid down `repeats` times back to back.
type Template = Pick<Seed, "shifts" | "leave"> & {
  start: string;
  repeats: number;
};

function addRepeats(seed: Seed, template: Template) {
  for (let i = 0; i < template.repeats; i++) {
    const shiftDate = (date: string) => addDays(date, 14 * i);
    seed.shifts.push(
      ...template.shifts.map((s) => ({
        ...s,
        start_date: shiftDate(s.start_date),
      })),
    );
    seed.leave.push(
      ...template.leave.map((l) => ({
        ...l,
        start_date: shiftDate(l.start_date),
        end_date: shiftDate(l.end_date),
      })),
    );
  }
}

function idsByKey(keys: string[]) {
  const ids = new Map(keys.map((key, i) => [key, i + 1]));
  return (key: string) => {
    const id = ids.get(key);
    if (id === undefined) throw new Error(`Seed references unknown "${key}"`);
    return id;
  };
}

// Usage: npm run db:seed -- [--reset]. --reset erases every table first.
async function main() {
  const reset = process.argv.includes("--reset");
  const seed: Seed = JSON.parse(readFileSync("data/seed.json", "utf8"));
  addRepeats(seed, JSON.parse(readFileSync("data/demo-period.json", "utf8")));

  const missing = seed.staff.filter((s) => s.employment_type === null);
  if (missing.length) {
    throw new Error(
      `employment_type is required; missing for: ${missing.map((s) => s.ref).join(", ")}`,
    );
  }

  const db = getDb();
  if (
    !reset &&
    ((await db.$count(station)) > 0 || (await db.$count(staff)) > 0)
  ) {
    throw new Error(
      "Database already has data; pass --reset to erase it and seed again.",
    );
  }

  const staffId = idsByKey(seed.staff.map((s) => s.ref));
  const shiftTypeId = idsByKey(seed.shift_types.map((t) => t.code));

  // Staff and shift types get explicit ids so dependent rows can reference them
  // in the same batch, which Neon runs as one transaction: all rows or none.
  await db.batch([
    // Inside the batch, so a failed insert also undoes the erase.
    db.execute(
      reset
        ? sql`truncate plan_log, leave, shift, staff_station, shift_type, staff, station restart identity`
        : sql`select 1`,
    ),
    db.insert(station).values(
      seed.stations.map((s) => ({
        code: s.code,
        openDays: s.open_days,
        priority: s.priority,
      })),
    ),
    db
      .insert(staff)
      .overridingSystemValue()
      .values(
        seed.staff.map((s) => ({
          id: staffId(s.ref),
          name: s.name,
          employmentType: s.employment_type!,
        })),
      ),
    db
      .insert(shiftType)
      .overridingSystemValue()
      .values(
        seed.shift_types.map((t) => ({
          id: shiftTypeId(t.code),
          code: t.code,
          stationCode: t.station_code,
          dayType: t.day_type,
          startTime: t.start_time,
          lengthMinutes: t.length_minutes,
          breaks: t.breaks.map((b) => ({
            start: b.start,
            lengthMinutes: b.length_minutes,
          })),
        })),
      ),
    db.insert(staffStation).values(
      seed.staff_station.map((r) => ({
        staffId: staffId(r.staff_ref),
        stationCode: r.station_code,
        status: r.status,
      })),
    ),
    db.insert(shift).values(
      seed.shifts.map((r) => ({
        staffId: r.staff_ref === null ? null : staffId(r.staff_ref),
        shiftTypeId: shiftTypeId(r.shift_type_code),
        startDate: r.start_date,
      })),
    ),
    db.insert(leave).values(
      seed.leave.map((r) => ({
        staffId: staffId(r.staff_ref),
        type: r.type,
        startDate: r.start_date,
        endDate: r.end_date,
      })),
    ),
    db.execute(
      sql`select setval(pg_get_serial_sequence('staff', 'id'), ${seed.staff.length})`,
    ),
    db.execute(
      sql`select setval(pg_get_serial_sequence('shift_type', 'id'), ${seed.shift_types.length})`,
    ),
  ]);

  console.log(
    `Seeded ${seed.stations.length} stations, ${seed.staff.length} staff, ` +
      `${seed.shift_types.length} shift types, ${seed.staff_station.length} staff_station, ` +
      `${seed.shifts.length} shifts, ${seed.leave.length} leave.`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
