import { canCover } from "./candidates";
import { compareFacts } from "@/policy/engine/rank";
import { computeGapFacts } from "@/policy/facts";
import { gapOrder } from "@/policy/rules/ranking";
import type { Leave, Schedule, Shift } from "@/types/schedule";

// Leave is whole days, both ends inclusive.
export const findLeave = (leave: Leave[], staffId: number, date: string) =>
  leave.find(
    (l) => l.staffId === staffId && l.startDate <= date && date <= l.endDate,
  );

// Any of the person's leave that shares at least one day with the range.
export const findOverlappingLeave = (
  leave: Leave[],
  staffId: number,
  startDate: string,
  endDate: string,
) =>
  leave.find(
    (l) =>
      l.staffId === staffId && l.startDate <= endDate && startDate <= l.endDate,
  );

// A gap is a shift nobody is on (leave is null) or whose staff is away on the
// day it starts.
export type Gap = { shift: Shift; leave: Leave | null };

// Only the period's own shifts count; border shifts are context for rest.
export function findGaps(schedule: Schedule): Gap[] {
  return schedule.shifts
    .flatMap((shift): Gap[] => {
      if (shift.staffId === null) return [{ shift, leave: null }];
      const leave = findLeave(schedule.leave, shift.staffId, shift.startDate);
      return leave ? [{ shift, leave }] : [];
    })
    .sort(
      (a, b) =>
        a.shift.startDate.localeCompare(b.shift.startDate) ||
        a.shift.id - b.shift.id,
    );
}

// The order to work through gaps in. `ownerId` had the shift, so they are not
// counted as able to cover it.
export function sortGaps<G extends { shift: Shift; ownerId: number | null }>(
  schedule: Schedule,
  gaps: G[],
): G[] {
  return gaps
    .map((gap) => {
      const eligibleCount = schedule.staff.filter(
        (s) =>
          s.id !== gap.ownerId &&
          canCover(schedule, s, { shiftId: gap.shift.id }),
      ).length;
      return {
        gap,
        facts: computeGapFacts(schedule, gap.shift, eligibleCount),
      };
    })
    .sort(
      (a, b) =>
        compareFacts(gapOrder, a.facts, b.facts) ||
        a.gap.shift.id - b.gap.shift.id,
    )
    .map(({ gap }) => gap);
}
