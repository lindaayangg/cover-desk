import { findLeave } from "@/domain/cover/gaps";
import { hoursBetween, overlaps } from "@/domain/time/interval";
import type { Target } from "@/domain/plan/plan";
import { computePayPeriod, computeWeek } from "@/domain/time/schedule";
import { buildContext, type Context } from "./context";
import type { Assessment } from "./types";
import type { Schedule, Shift, Staff } from "@/types/schedule";

// Every fact the rules can talk about; the registry below has one function for
// each.
type Facts = {
  onLeave: boolean;
  alreadyBooked: boolean;
  restHours: number;
  stationStatus: "qualified" | "excluded" | "unknown";
  // Hours in the week including this shift.
  weekHours: number;
  // Shifts in the schedule period including this shift.
  periodShifts: number;
  employmentType: Staff["employmentType"];
};

export const ELIGIBILITY_FACTS = [
  "onLeave",
  "alreadyBooked",
  "restHours",
  "stationStatus",
  "employmentType",
] as const;
export type EligibilityFacts = Pick<Facts, (typeof ELIGIBILITY_FACTS)[number]>;

export const OVERTIME_FACTS = [
  "weekHours",
  "periodShifts",
  "employmentType",
] as const;
export type OvertimeFacts = Pick<Facts, (typeof OVERTIME_FACTS)[number]>;

// What the order of candidates is decided on, for people who can cover.
export type RankFacts = Pick<
  Facts,
  "stationStatus" | "weekHours" | "periodShifts" | "employmentType"
> & {
  needsApproval: boolean;
  overtime: boolean;
  // They are the only cover for another gap, and this shift would stop that.
  neededElsewhere: boolean;
};

export type GapFacts = {
  date: string;
  stationPriority: number;
  eligibleCount: number;
  startTime: string;
};

const isWithin = (date: string, range: { start: string; end: string }) =>
  date >= range.start && date <= range.end;

const factRegistry = {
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

function computeFacts<K extends keyof Facts>(
  keys: readonly K[],
  schedule: Schedule,
  candidate: Staff,
  target: Target,
) {
  const context = buildContext(schedule, candidate, target);
  return Object.fromEntries(
    keys.map((key) => [key, factRegistry[key](context)]),
  ) as Pick<Facts, K>;
}

export const computeEligibilityFacts = (
  schedule: Schedule,
  candidate: Staff,
  target: Target,
): EligibilityFacts =>
  computeFacts(ELIGIBILITY_FACTS, schedule, candidate, target);

export const computeOvertimeFacts = (
  schedule: Schedule,
  candidate: Staff,
  target: Target,
): OvertimeFacts => computeFacts(OVERTIME_FACTS, schedule, candidate, target);

export function computeRankFacts(
  schedule: Schedule,
  staff: Staff,
  target: Target,
  { eligibility, overtime }: Assessment,
  neededElsewhere: boolean,
): RankFacts {
  const { stationStatus, employmentType } = computeEligibilityFacts(
    schedule,
    staff,
    target,
  );
  const { weekHours, periodShifts } = computeOvertimeFacts(
    schedule,
    staff,
    target,
  );
  return {
    stationStatus,
    employmentType,
    weekHours,
    periodShifts,
    needsApproval: eligibility.status === "needs_approval",
    overtime: overtime.applies,
    neededElsewhere,
  };
}

export function computeGapFacts(
  schedule: Schedule,
  shift: Shift,
  eligibleCount: number,
): GapFacts {
  const type = schedule.shiftTypes.find((t) => t.id === shift.shiftTypeId)!;
  const station = schedule.stations.find((s) => s.code === type.stationCode)!;
  return {
    date: shift.startDate,
    stationPriority: station.priority,
    eligibleCount,
    startTime: type.startTime,
  };
}
