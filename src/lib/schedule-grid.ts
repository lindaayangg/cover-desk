import { datesBetween } from "@/lib/dates";
import type { Leave, Schedule, Staff } from "@/types/schedule";

export type Cell = {
  shiftCodes: string[];
  leaveType: Leave["type"] | null;
  // Someone is rostered on a day they are away.
  uncovered: boolean;
};

export type Grid = {
  days: string[];
  rows: { staff: Staff; cells: Cell[] }[];
};

// One row per person and one cell per day of the period.
export function buildGrid(schedule: Schedule): Grid {
  const codeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t.code]));
  const days = datesBetween(schedule.start, schedule.end);

  const rows = schedule.staff.map((staff) => {
    const shifts = schedule.shifts.filter((s) => s.staffId === staff.id);
    const leave = schedule.leave.filter((l) => l.staffId === staff.id);

    const cells = days.map((day) => {
      const shiftCodes = shifts
        .filter((s) => s.startDate === day)
        .map((s) => codeOf.get(s.shiftTypeId)!);
      const leaveType =
        leave.find((l) => l.startDate <= day && day <= l.endDate)?.type ?? null;
      return {
        shiftCodes,
        leaveType,
        uncovered: shiftCodes.length > 0 && leaveType !== null,
      };
    });
    return { staff, cells };
  });

  return { days, rows };
}
