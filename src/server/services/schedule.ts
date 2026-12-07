import { isCalendarDate } from "@/lib/dates";
import { computePayPeriod } from "@/domain/time/schedule";
import { loadFingerprint, loadScheduleRows } from "@/server/db/schedule";
import type { Schedule } from "@/types/schedule";

export class InvalidScheduleError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join("; "));
  }
}

function parsePeriod(date: unknown) {
  if (!isCalendarDate(date)) {
    throw new InvalidScheduleError(["date must be a real date as YYYY-MM-DD"]);
  }
  const period = computePayPeriod(date);
  // The day before and after the period must still be real dates.
  const isFourDigitYear = (d: string) => /^\d{4}-/.test(d);
  if (
    !isFourDigitYear(period.start) ||
    !isFourDigitYear(period.end) ||
    period.start <= "0001-01-01" ||
    period.end >= "9999-12-31"
  ) {
    throw new InvalidScheduleError(["date is outside the supported range"]);
  }
  return period;
}

export async function getSchedule(date: unknown): Promise<Schedule> {
  const period = parsePeriod(date);
  return {
    ...period,
    ...(await loadScheduleRows(period.start, period.end)),
  };
}

// The digest is read before the rows, so a change in between can only make it
// stale (the save is refused), never hide a change.
export async function getScheduleSnapshot(date: unknown) {
  const period = parsePeriod(date);
  const fingerprint = await loadFingerprint(period.start, period.end);
  return {
    fingerprint,
    schedule: {
      ...period,
      ...(await loadScheduleRows(period.start, period.end)),
    } satisfies Schedule,
  };
}
