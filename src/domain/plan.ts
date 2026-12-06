import type { Leave, Schedule, Shift } from "@/types/schedule";

// One operation in the plan. Nothing is saved until the manager approves.
export type Operation =
  | {
      kind: "add_leave";
      staffId: number;
      type: Leave["type"];
      startDate: string;
      endDate: string;
    }
  | { kind: "remove_leave"; leaveId: number }
  | {
      kind: "assign_shift";
      staffId: number;
      shiftTypeId: number;
      startDate: string;
    }
  | { kind: "remove_shift"; shiftId: number };

// Planned leave and shifts have no database id yet, so each gets a negative
// one from its position in the plan.
export const planIndex = (row: { id: number }) =>
  row.id < 0 ? -row.id - 1 : null;

// The schedule as it would be if the whole plan were approved.
export function applyPlan(schedule: Schedule, plan: Operation[]): Schedule {
  const removedLeave = new Set<number>();
  const removedShifts = new Set<number>();
  const addedLeave: Leave[] = [];
  const addedShifts: Shift[] = [];

  plan.forEach((operation, i) => {
    const id = -(i + 1);
    switch (operation.kind) {
      case "add_leave":
        addedLeave.push({
          id,
          staffId: operation.staffId,
          type: operation.type,
          startDate: operation.startDate,
          endDate: operation.endDate,
        });
        break;
      case "remove_leave":
        removedLeave.add(operation.leaveId);
        break;
      case "assign_shift":
        addedShifts.push({
          id,
          staffId: operation.staffId,
          shiftTypeId: operation.shiftTypeId,
          startDate: operation.startDate,
        });
        break;
      case "remove_shift":
        removedShifts.add(operation.shiftId);
        break;
    }
  });

  return {
    ...schedule,
    leave: [
      ...schedule.leave.filter((l) => !removedLeave.has(l.id)),
      ...addedLeave,
    ],
    shifts: [
      ...schedule.shifts.filter((s) => !removedShifts.has(s.id)),
      ...addedShifts,
    ],
  };
}
