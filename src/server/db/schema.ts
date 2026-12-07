import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Operation } from "@/domain/plan/plan";

export const employmentType = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "casual",
  "student",
]);
export const openDays = pgEnum("open_days", ["all", "weekdays"]);
export const stationStatus = pgEnum("station_status", [
  "qualified",
  "excluded",
]);
export const leaveType = pgEnum("leave_type", [
  "vacation",
  "unpaid_sick",
  "paid_sick",
  "bereavement",
  "off",
  "other",
]);
export const dayType = pgEnum("day_type", ["weekday", "weekend"]);

export const staff = pgTable("staff", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  employmentType: employmentType().notNull(),
});

export const station = pgTable("station", {
  code: text().primaryKey(),
  openDays: openDays().notNull(),
  // 1 is filled first. A new station is least important until someone says.
  priority: integer().notNull().default(3),
});

// A missing row means "not recorded", which is neither qualified nor excluded.
export const staffStation = pgTable(
  "staff_station",
  {
    staffId: integer()
      .notNull()
      .references(() => staff.id),
    stationCode: text()
      .notNull()
      .references(() => station.code),
    status: stationStatus().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.staffId, t.stationCode] }),
    index().on(t.stationCode),
  ],
);

// Times are time of day ("HH:MM"); lengths are minutes. A shift or break that
// runs past midnight is start + length, not a separate end.
type ShiftBreak = { start: string; lengthMinutes: number };

export const shiftType = pgTable(
  "shift_type",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    code: text().notNull().unique(),
    stationCode: text()
      .notNull()
      .references(() => station.code),
    dayType: dayType().notNull(),
    startTime: time().notNull(),
    lengthMinutes: integer().notNull(),
    breaks: jsonb().$type<ShiftBreak[]>().notNull().default([]),
  },
  (t) => [index().on(t.stationCode)],
);

// start_date is the day the shift begins; an overnight shift ends the next day.
// A null staff_id is an open shift: it exists but nobody is on it yet.
export const shift = pgTable(
  "shift",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    shiftTypeId: integer()
      .notNull()
      .references(() => shiftType.id),
    staffId: integer().references(() => staff.id),
    startDate: date().notNull(),
  },
  (t) => [index().on(t.staffId, t.startDate), index().on(t.startDate)],
);

// Whole days only, both ends inclusive. A shift is uncovered when its staff and
// start date fall inside one of that person's leave rows.
export const leave = pgTable(
  "leave",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    staffId: integer()
      .notNull()
      .references(() => staff.id),
    type: leaveType().notNull(),
    startDate: date().notNull(),
    endDate: date().notNull(),
  },
  (t) => [
    check("leave_dates_ordered", sql`${t.endDate} >= ${t.startDate}`),
    index().on(t.staffId, t.startDate, t.endDate),
  ],
);

// One row per approved plan, written in the same transaction as the plan.
export const planLog = pgTable("plan_log", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  appliedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  operations: jsonb().$type<Operation[]>().notNull(),
});
