import { hoursBetween, overlaps } from "@/lib/interval";
import { scheduleFor, weekFor } from "@/lib/schedule";
import type { Context } from "./context";
import type { Facts } from "./types";

const within = (date: string, range: { start: string; end: string }) =>
  date >= range.start && date <= range.end;

export const registry = {
  onLeave: (c) =>
    c.schedule.leave.some(
      (l) =>
        l.staffId === c.candidate.id &&
        l.startDate <= c.target.startDate &&
        c.target.startDate <= l.endDate,
    ),

  alreadyBooked: (c) =>
    c.existingShifts.some((s) => overlaps(s.interval, c.target.interval)),

  // Overlapping shifts are alreadyBooked's concern, not a rest problem.
  restHours: (c) =>
    Math.min(
      Infinity,
      ...c.existingShifts
        .filter((s) => !overlaps(s.interval, c.target.interval))
        .map((s) => hoursBetween(s.interval, c.target.interval)),
    ),

  stationStatus: (c) =>
    c.schedule.staffStations.find(
      (q) =>
        q.staffId === c.candidate.id &&
        q.stationCode === c.shiftType.stationCode,
    )?.status ?? "unknown",

  // Break time counts as worked.
  weekHours: (c) => {
    const week = weekFor(c.target.startDate);
    const minutes = c.existingShifts
      .filter((o) => within(o.startDate, week))
      .reduce(
        (sum, o) => sum + o.shiftType.lengthMinutes,
        c.shiftType.lengthMinutes,
      );
    return minutes / 60;
  },

  periodShifts: (c) => {
    const period = scheduleFor(c.target.startDate);
    return (
      c.existingShifts.filter((o) => within(o.startDate, period)).length + 1
    );
  },

  employmentType: (c) => c.candidate.employmentType,
} satisfies { [K in keyof Facts]: (context: Context) => Facts[K] };
