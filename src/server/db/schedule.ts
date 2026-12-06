import "server-only";
import { and, gte, lte } from "drizzle-orm";
import { getDb } from "@/server/db";
import { addDays } from "@/lib/dates";
import {
  leave,
  shift,
  shiftType,
  staff,
  staffStation,
} from "@/server/db/schema";

export async function loadScheduleRows(start: string, end: string) {
  const db = getDb();
  const [staffRows, staffStations, shiftTypes, wideShifts, leaves] =
    await Promise.all([
      db.select().from(staff),
      db.select().from(staffStation),
      db.select().from(shiftType),
      db
        .select()
        .from(shift)
        .where(
          and(
            gte(shift.startDate, addDays(start, -1)),
            lte(shift.startDate, addDays(end, 1)),
          ),
        ),
      db
        .select()
        .from(leave)
        .where(and(lte(leave.startDate, end), gte(leave.endDate, start))),
    ]);
  const inPeriod = (s: { startDate: string }) =>
    s.startDate >= start && s.startDate <= end;
  return {
    staff: staffRows,
    staffStations,
    shiftTypes,
    shifts: wideShifts.filter(inPeriod),
    borderShifts: wideShifts.filter((s) => !inPeriod(s)),
    leave: leaves,
  };
}
