import "server-only";
import { and, gte, lte, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { addDays } from "@/lib/dates";
import {
  leave,
  shift,
  shiftType,
  staff,
  staffStation,
  station,
} from "@/server/db/schema";

export async function loadScheduleRows(start: string, end: string) {
  const db = getDb();
  const [staffRows, stations, staffStations, shiftTypes, wideShifts, leaves] =
    await Promise.all([
      db.select().from(staff),
      db.select().from(station),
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
      // Later leave too: new leave can run past the period and must not
      // overlap it.
      db.select().from(leave).where(gte(leave.endDate, start)),
    ]);
  const isInPeriod = (s: { startDate: string }) =>
    s.startDate >= start && s.startDate <= end;
  return {
    staff: staffRows,
    stations,
    staffStations,
    shiftTypes,
    shifts: wideShifts.filter(isInPeriod),
    borderShifts: wideShifts.filter((s) => !isInPeriod(s)),
    leave: leaves,
  };
}

// A short digest of every shift and leave row the period's checks depend on.
// Cover is only saved if it is unchanged, so two approvals cannot both win.
export const fingerprintSql = (start: string, end: string) => sql`
  select md5(coalesce(string_agg(r, ',' order by r), '')) as digest from (
    select 's' || id || ':' || coalesce(staff_id::text, '') || ':' ||
      shift_type_id || ':' || start_date as r
    from shift
    where start_date >= (${start}::date - 1) and start_date <= (${end}::date + 1)
    union all
    select 'l' || id || ':' || staff_id || ':' || type || ':' || start_date ||
      ':' || end_date
    from leave
    where end_date >= ${start}::date
  ) t`;

export async function loadFingerprint(start: string, end: string) {
  const result = await getDb().execute(fingerprintSql(start, end));
  return (result.rows[0] as { digest: string }).digest;
}
