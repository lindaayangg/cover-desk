import { findLeave } from "@/domain/cover/gaps";
import type { Leave, Schedule, Shift } from "@/types/schedule";

export type CellItem = {
  shift: Shift;
  // gap: owner is away. unassigned: nobody is on it now. planned: a new or
  // reassigned shift that is not saved yet.
  state: "normal" | "gap" | "unassigned" | "planned";
};

// A shift that still needs someone, or did before someone was picked for it.
export type OpenShift = {
  shift: Shift;
  cause: { kind: "leave"; leave: Leave } | { kind: "unassigned" };
};

export const cellKey = (staffId: number, date: string) => `${staffId}|${date}`;

// What each person/day cell shows, with the plan already applied. Shifts nobody
// is on stay in the cell of whoever had them before, so the change is visible.
export function buildCells(
  base: Schedule,
  effective: Schedule,
  uncovered: OpenShift[],
) {
  const cells = new Map<string, CellItem[]>();
  const open = new Map<string, CellItem[]>();
  const push = (map: Map<string, CellItem[]>, key: string, item: CellItem) =>
    map.set(key, [...(map.get(key) ?? []), item]);

  const baseOwner = new Map(base.shifts.map((s) => [s.id, s.staffId]));
  for (const shift of effective.shifts) {
    if (shift.staffId === null) continue;
    const state: CellItem["state"] = findLeave(
      effective.leave,
      shift.staffId,
      shift.startDate,
    )
      ? "gap"
      : baseOwner.get(shift.id) !== shift.staffId
        ? "planned"
        : "normal";
    push(cells, cellKey(shift.staffId, shift.startDate), { shift, state });
  }

  for (const { shift, cause } of uncovered) {
    if (cause.kind !== "unassigned") continue;
    const formerOwner = baseOwner.get(shift.id);
    if (formerOwner == null) {
      push(open, shift.startDate, { shift, state: "unassigned" });
    } else {
      push(cells, cellKey(formerOwner, shift.startDate), {
        shift,
        state: "unassigned",
      });
    }
  }
  return { cells, open };
}

// Who had the shift before the plan took it away, if anyone.
export function formerOwnerId(base: Schedule, { shift, cause }: OpenShift) {
  return cause.kind === "leave"
    ? cause.leave.staffId
    : (base.shifts.find((s) => s.id === shift.id)?.staffId ?? null);
}
