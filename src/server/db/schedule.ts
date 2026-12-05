import "server-only";
import { and, gte, lte } from "drizzle-orm";
import { getDb } from "@/server/db";
import { leave, shift, shiftType, staff } from "@/server/db/schema";

export async function loadScheduleRows(start: string, end: string) {
  const db = getDb();
  const [staffRows, shiftTypes, shifts, leaves] = await Promise.all([
    db.select().from(staff),
    db.select().from(shiftType),
    db
      .select()
      .from(shift)
      .where(and(gte(shift.startDate, start), lte(shift.startDate, end))),
    db
      .select()
      .from(leave)
      .where(and(lte(leave.startDate, end), gte(leave.endDate, start))),
  ]);
  return { staff: staffRows, shiftTypes, shifts, leave: leaves };
}
