import { findLeave, findOverlappingLeave } from "@/domain/cover/gaps";
import { applyPlan, type Operation } from "./plan";
import { checkEligibility } from "@/policy/engine/evaluate";
import { computeEligibilityFacts } from "@/policy/facts";
import { isWeekend } from "@/lib/dates";
import type { Schedule } from "@/types/schedule";

const isInPeriod = (schedule: Schedule, date: string) =>
  date >= schedule.start && date <= schedule.end;

// What is wrong with one operation, judged against the schedule as it stands
// once the operations before it have been applied.
function checkProblems(current: Schedule, operation: Operation) {
  const findStaff = (id: number) => current.staff.find((s) => s.id === id);
  const findShiftCode = (shiftTypeId: number) =>
    current.shiftTypes.find((t) => t.id === shiftTypeId)?.code;

  switch (operation.kind) {
    case "add_leave":
      if (!findStaff(operation.staffId)) return "unknown staff member";
      if (!isInPeriod(current, operation.startDate)) {
        return "leave must start within this pay period";
      }
      if (
        findOverlappingLeave(
          current.leave,
          operation.staffId,
          operation.startDate,
          operation.endDate,
        )
      ) {
        return `${findStaff(operation.staffId)!.name} already has leave on some of those days`;
      }
      return null;

    case "remove_leave":
      return current.leave.some((l) => l.id === operation.leaveId)
        ? null
        : "that leave is not in this pay period, or was already removed";

    case "unassign_shift":
    case "delete_shift": {
      const shift = current.shifts.find((s) => s.id === operation.shiftId);
      if (!shift) {
        return "that shift is not in this pay period, or was already removed";
      }
      return operation.kind === "unassign_shift" && shift.staffId === null
        ? "nobody is on that shift"
        : null;
    }

    case "assign_shift": {
      const staff = findStaff(operation.staffId);
      if (!staff) return "unknown staff member";
      const { target } = operation;

      let code: string | undefined;
      let date: string;
      if ("shiftId" in target) {
        const shift = current.shifts.find((s) => s.id === target.shiftId);
        if (!shift) return "that shift is not in this pay period";
        if (
          shift.staffId !== null &&
          !findLeave(current.leave, shift.staffId, shift.startDate)
        ) {
          return "that shift is already covered; unassign it first";
        }
        code = findShiftCode(shift.shiftTypeId);
        date = shift.startDate;
      } else {
        const type = current.shiftTypes.find(
          (t) => t.id === target.shiftTypeId,
        );
        if (!type) return "unknown shift type";
        code = type.code;
        if (!isInPeriod(current, target.startDate)) {
          return "shift must be within this pay period";
        }
        if ((type.dayType === "weekend") !== isWeekend(target.startDate)) {
          return `${type.code} is a ${type.dayType} shift, not for ${target.startDate}`;
        }
        date = target.startDate;
      }

      const eligibility = checkEligibility(
        computeEligibilityFacts(current, staff, target),
      );
      if (eligibility.status !== "blocked") return null;
      const why = eligibility.reasons
        .filter((r) => r.outcome === "blocked")
        .map((r) => r.label)
        .join(", ");
      return `${staff.name} cannot take ${code} on ${date}: ${why}`;
    }
  }
}

// Replays the plan one operation at a time and returns everything that stops
// it being approved. Shifts left uncovered are a warning, never an error.
export function checkPlan(schedule: Schedule, plan: Operation[]): string[] {
  return plan.flatMap((operation, i) => {
    const problem = checkProblems(
      applyPlan(schedule, plan.slice(0, i)),
      operation,
    );
    return problem ? [`Action ${i + 1}: ${problem}`] : [];
  });
}

// Splits a plan made on an older schedule into the actions that still work and
// the ones that do not, for example because they were saved and connection dropped.
export function computeValidPlan(schedule: Schedule, plan: Operation[]) {
  const kept: Operation[] = [];
  const dropped: { operation: Operation; reason: string }[] = [];
  for (const operation of plan) {
    const reason = checkProblems(applyPlan(schedule, kept), operation);
    if (reason) dropped.push({ operation, reason });
    else kept.push(operation);
  }
  return { kept, dropped };
}
