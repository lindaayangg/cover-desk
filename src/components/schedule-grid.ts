import { datesBetween } from "@/lib/dates";
import { findLeave } from "@/domain/gaps";
import type { Leave, Schedule, Staff } from "@/types/schedule";

export type Cell = {
  shifts: { id: number; code: string }[];
  leave: Leave | null;
  // Someone is rostered on a day they are away.
  uncovered: boolean;
};

export type Grid = {
  days: string[];
  rows: { staff: Staff; cells: Cell[] }[];
  // Shifts nobody is on, one entry per day.
  open: Cell["shifts"][];
};

// One row per person and one cell per day of the period.
export function buildGrid(schedule: Schedule): Grid {
  const codeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t.code]));
  const days = datesBetween(schedule.start, schedule.end);

  const rows = schedule.staff.map((staff) => {
    const shifts = schedule.shifts.filter((s) => s.staffId === staff.id);

    const cells = days.map((day) => {
      const dayShifts = shifts
        .filter((s) => s.startDate === day)
        .map((s) => ({ id: s.id, code: codeOf.get(s.shiftTypeId)! }));
      const leave = findLeave(schedule.leave, staff.id, day) ?? null;
      return {
        shifts: dayShifts,
        leave,
        uncovered: dayShifts.length > 0 && leave !== null,
      };
    });
    return { staff, cells };
  });

  const open = days.map((day) =>
    schedule.shifts
      .filter((s) => s.staffId === null && s.startDate === day)
      .map((s) => ({ id: s.id, code: codeOf.get(s.shiftTypeId)! })),
  );

  return { days, rows, open };
}
