import type { ShiftType } from "@/types/schedule";

// A stretch of time, in milliseconds since the epoch.
export type Interval = { start: number; end: number };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

// A shift that runs past midnight simply ends the next day.
export function computeShiftInterval(
  startDate: string,
  shiftType: Pick<ShiftType, "startTime" | "lengthMinutes">,
): Interval {
  const [hours, minutes] = shiftType.startTime.split(":").map(Number);
  const start =
    Date.parse(`${startDate}T00:00:00Z`) + (hours * 60 + minutes) * MINUTE_MS;
  return { start, end: start + shiftType.lengthMinutes * MINUTE_MS };
}

// Intervals that only touch do not overlap.
export function overlaps(a: Interval, b: Interval) {
  return a.start < b.end && b.start < a.end;
}

// Clear time between two intervals that do not overlap; 0 when they touch.
export function hoursBetween(a: Interval, b: Interval) {
  return Math.max(b.start - a.end, a.start - b.end) / HOUR_MS;
}
