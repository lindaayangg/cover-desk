import type { Leave, Schedule, Shift } from "@/types/schedule";

// Leave is whole days, both ends inclusive.
export const findLeave = (leave: Leave[], staffId: number, date: string) =>
  leave.find(
    (l) => l.staffId === staffId && l.startDate <= date && date <= l.endDate,
  );

// A gap is a shift nobody is on (leave is null) or whose staff is away on the
// day it starts.
export type Gap = { shift: Shift; leave: Leave | null };

// Gaps the plan creates, apart from ones that were already there before it.
export function classifyGaps(before: Schedule, after: Schedule) {
  const existingIds = new Set(findGaps(before).map((g) => g.shift.id));
  const gaps = findGaps(after);
  return {
    created: gaps.filter((g) => !existingIds.has(g.shift.id)),
    existing: gaps.filter((g) => existingIds.has(g.shift.id)),
  };
}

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
