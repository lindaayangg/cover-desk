import type { Leave, Schedule, Shift } from "@/types/schedule";

type Slot = { shiftTypeId: number; startDate: string };

// The shift to put someone on: one that already exists (open, or its owner is
// away) or a new one that has no row yet.
export type Target = { shiftId: number } | Slot;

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
  | { kind: "assign_shift"; staffId: number; target: Target }
  // The shift stays but nobody is on it, which makes it a gap to cover.
  | { kind: "unassign_shift"; shiftId: number }
  // The slot is not needed any more, so it is not a gap.
  | { kind: "delete_shift"; shiftId: number };

// Planned leave and shifts have no database id yet, so each gets a negative
// one from its position in the plan.
export const planIndex = (row: { id: number }) =>
  row.id < 0 ? -row.id - 1 : null;

// The schedule as it would be if the whole plan were approved.
export function applyPlan(schedule: Schedule, plan: Operation[]): Schedule {
  const removedLeave = new Set<number>();
  const owners = new Map<number, number | null>();
  const deletedShifts = new Set<number>();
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
        if ("shiftId" in operation.target) {
          owners.set(operation.target.shiftId, operation.staffId);
        } else {
          addedShifts.push({
            id,
            staffId: operation.staffId,
            ...operation.target,
          });
        }
        break;
      case "unassign_shift":
        owners.set(operation.shiftId, null);
        break;
      case "delete_shift":
        deletedShifts.add(operation.shiftId);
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
      ...schedule.shifts
        .filter((s) => !deletedShifts.has(s.id))
        .map((s) =>
          owners.has(s.id) ? { ...s, staffId: owners.get(s.id)! } : s,
        ),
      ...addedShifts,
    ],
  };
}

// The plan after choosing someone to cover a gap.
export function planCover(
  plan: Operation[],
  shift: Shift,
  staffId: number,
): Operation[] {
  const index = planIndex(shift);
  if (index === null) {
    return [
      ...plan,
      { kind: "assign_shift", staffId, target: { shiftId: shift.id } },
    ];
  }
  return plan.map((operation, i) =>
    i === index
      ? {
          kind: "assign_shift",
          staffId,
          target: {
            shiftTypeId: shift.shiftTypeId,
            startDate: shift.startDate,
          },
        }
      : operation,
  );
}

// The plan after deciding a shift is not needed. A shift that is only planned
// is simply dropped from the plan.
export function planShiftDelete(plan: Operation[], shift: Shift): Operation[] {
  const index = planIndex(shift);
  return index === null
    ? [...plan, { kind: "delete_shift", shiftId: shift.id }]
    : plan.filter((_, i) => i !== index);
}
