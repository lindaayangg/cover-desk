import { shiftInterval, type Interval } from "@/domain/interval";
import type { Schedule, ShiftType, Staff } from "@/types/schedule";

type Slot = { shiftTypeId: number; startDate: string };

// The shift to fill: one that already exists (its owner is out, or it is being
// reassigned) or a new one that has no row yet.
export type Target = { shiftId: number } | Slot;

// Everything the facts are worked out from, built once per candidate and shift.
export type Context = {
  schedule: Schedule;
  // The person who would fill the shift.
  candidate: Staff;
  // The shift being filled, resolved from the target.
  target: {
    shiftTypeId: number;
    startDate: string;
    interval: Interval;
  };
  shiftType: ShiftType;
  // The candidate's other shifts, excluding the one being filled.
  existingShifts: {
    startDate: string;
    shiftType: ShiftType;
    interval: Interval;
  }[];
};

function resolve(schedule: Schedule, target: Target) {
  if (!("shiftId" in target)) return { slot: target, existingId: undefined };
  const row = schedule.shifts.find((s) => s.id === target.shiftId);
  if (!row) throw new Error(`Unknown shift ${target.shiftId}`);
  return {
    slot: { shiftTypeId: row.shiftTypeId, startDate: row.startDate },
    existingId: row.id,
  };
}

// Gathers what the facts need about one candidate and the shift they would fill.
export function buildContext(
  schedule: Schedule,
  candidate: Staff,
  requested: Target,
): Context {
  const { slot, existingId } = resolve(schedule, requested);
  const shiftType = schedule.shiftTypes.find((t) => t.id === slot.shiftTypeId);
  if (!shiftType) throw new Error(`Unknown shift type ${slot.shiftTypeId}`);

  const typeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t]));
  const existingShifts = [...schedule.shifts, ...schedule.borderShifts]
    .filter((s) => s.staffId === candidate.id && s.id !== existingId)
    .map((s) => {
      const type = typeOf.get(s.shiftTypeId)!;
      return {
        startDate: s.startDate,
        shiftType: type,
        interval: shiftInterval(s.startDate, type),
      };
    });

  return {
    schedule,
    candidate,
    target: { ...slot, interval: shiftInterval(slot.startDate, shiftType) },
    shiftType,
    existingShifts,
  };
}
