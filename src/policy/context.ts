import { findLeave } from "@/domain/cover/gaps";
import { computeShiftInterval, type Interval } from "@/domain/time/interval";
import type { Target } from "@/domain/plan/plan";
import type { Schedule, ShiftType, Staff } from "@/types/schedule";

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
  // The candidate's other shifts that they will actually work: not the one
  // being filled, and not ones that fall on a day they are away.
  existingShifts: {
    startDate: string;
    shiftType: ShiftType;
    interval: Interval;
  }[];
};

function resolveTarget(schedule: Schedule, target: Target) {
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
  const { slot, existingId } = resolveTarget(schedule, requested);
  const shiftType = schedule.shiftTypes.find((t) => t.id === slot.shiftTypeId);
  if (!shiftType) throw new Error(`Unknown shift type ${slot.shiftTypeId}`);

  const typeOf = new Map(schedule.shiftTypes.map((t) => [t.id, t]));
  const existingShifts = [...schedule.shifts, ...schedule.borderShifts]
    .filter(
      (s) =>
        s.staffId === candidate.id &&
        s.id !== existingId &&
        !findLeave(schedule.leave, candidate.id, s.startDate),
    )
    .map((s) => {
      const type = typeOf.get(s.shiftTypeId)!;
      return {
        startDate: s.startDate,
        shiftType: type,
        interval: computeShiftInterval(s.startDate, type),
      };
    });

  return {
    schedule,
    candidate,
    target: {
      ...slot,
      interval: computeShiftInterval(slot.startDate, shiftType),
    },
    shiftType,
    existingShifts,
  };
}
