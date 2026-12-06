import { isCalendarDate } from "@/lib/dates";
import { scheduleFor as scheduleForDate } from "@/domain/schedule";
import { loadScheduleRows } from "@/server/db/schedule";
import type { Schedule } from "@/types/schedule";

export class InvalidScheduleError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join("; "));
  }
}

export async function getSchedule(date: unknown): Promise<Schedule> {
  if (!isCalendarDate(date)) {
    throw new InvalidScheduleError(["date must be a real date as YYYY-MM-DD"]);
  }
  const period = scheduleForDate(date);
  return {
    ...period,
    ...(await loadScheduleRows(period.start, period.end)),
  };
}
