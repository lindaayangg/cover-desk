import { findLeave } from "@/domain/gaps";
import { hoursBetween, overlaps } from "@/domain/interval";
import { computePayPeriod, computeWeek } from "@/domain/schedule";
import type { Context } from "./context";
import type { Facts } from "./types";

const isWithin = (date: string, range: { start: string; end: string }) =>
  date >= range.start && date <= range.end;

export const registry = {
  onLeave: (c) =>
    !!findLeave(c.schedule.leave, c.candidate.id, c.target.startDate),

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
    const week = computeWeek(c.target.startDate);
    const minutes = c.existingShifts
      .filter((o) => isWithin(o.startDate, week))
      .reduce(
        (sum, o) => sum + o.shiftType.lengthMinutes,
        c.shiftType.lengthMinutes,
      );
    return minutes / 60;
  },

  periodShifts: (c) => {
    const period = computePayPeriod(c.target.startDate);
    return (
      c.existingShifts.filter((o) => isWithin(o.startDate, period)).length + 1
    );
  },

  employmentType: (c) => c.candidate.employmentType,
} satisfies { [K in keyof Facts]: (context: Context) => Facts[K] };
