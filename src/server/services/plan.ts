import { findGaps } from "@/domain/cover/gaps";
import { applyPlan, type Operation } from "@/domain/plan/plan";
import { isId } from "@/lib/ids";
import { checkPlan } from "@/domain/plan/check-plan";
import { persistPlan, ScheduleChangedError } from "@/server/db/plan";
import { parseLeave } from "./leave";
import { getScheduleSnapshot, InvalidScheduleError } from "./schedule";
import { parseShift } from "./shift";

type ParseResult =
  { ok: true; value: Operation[] } | { ok: false; errors: string[] };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// One operation from untrusted input; the errors name the field at fault.
function parseOperation(input: unknown): Operation | string[] {
  if (!isObject(input)) return ["must be an object"];

  switch (input.kind) {
    case "add_leave": {
      const parsed = parseLeave(input);
      if (!parsed.ok) return parsed.errors;
      const { staffId, type, startDate, endDate } = parsed.value;
      return { kind: "add_leave", staffId, type, startDate, endDate };
    }
    case "remove_leave":
      return isId(input.leaveId)
        ? { kind: "remove_leave", leaveId: input.leaveId }
        : ["leaveId must be a valid id"];
    case "unassign_shift":
    case "delete_shift":
      return isId(input.shiftId)
        ? { kind: input.kind, shiftId: input.shiftId }
        : ["shiftId must be a valid id"];
    case "assign_shift": {
      if (!isId(input.staffId)) return ["staffId must be a valid id"];
      const { staffId } = input;
      const { target } = input;
      if (!isObject(target)) return ["target must be an object"];
      if ("shiftId" in target) {
        return isId(target.shiftId)
          ? {
              kind: "assign_shift",
              staffId,
              target: { shiftId: target.shiftId },
            }
          : ["target.shiftId must be a valid id"];
      }
      const slot = parseShift({ staffId, ...target });
      if (!slot.ok) return slot.errors;
      const { shiftTypeId, startDate } = slot.value;
      return {
        kind: "assign_shift",
        staffId,
        target: { shiftTypeId, startDate },
      };
    }
    default:
      return ["kind is not a known operation"];
  }
}

export function parsePlan(input: unknown): ParseResult {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, errors: ["plan must be a non-empty list"] };
  }
  const errors: string[] = [];
  const value: Operation[] = [];
  input.forEach((raw, i) => {
    const parsed = parseOperation(raw);
    if (Array.isArray(parsed)) {
      errors.push(...parsed.map((e) => `plan[${i}]: ${e}`));
    } else {
      value.push(parsed);
    }
  });
  return errors.length ? { ok: false, errors } : { ok: true, value };
}

type ApproveResult =
  | { ok: true; applied: number; uncovered: number }
  | { ok: false; status: 400 | 409; errors: string[] };

// Replays the plan on the server against the saved schedule and saves it in one
// transaction that is refused if the period changed since it was read. Uncovered
// shifts are reported, not refused.
export async function approvePlan(
  date: unknown,
  input: unknown,
): Promise<ApproveResult> {
  const parsed = parsePlan(input);
  if (!parsed.ok) return { ok: false, status: 400, errors: parsed.errors };
  const plan = parsed.value;

  let snapshot;
  try {
    snapshot = await getScheduleSnapshot(date);
  } catch (e) {
    if (e instanceof InvalidScheduleError) {
      return { ok: false, status: 400, errors: e.errors };
    }
    throw e;
  }

  const { schedule, fingerprint } = snapshot;
  const errors = checkPlan(schedule, plan);
  if (errors.length) return { ok: false, status: 409, errors };

  try {
    await persistPlan(plan, {
      start: schedule.start,
      end: schedule.end,
      fingerprint,
    });
  } catch (e) {
    if (e instanceof ScheduleChangedError) {
      return {
        ok: false,
        status: 409,
        errors: [
          "The schedule changed while you were working. Reload the schedule and review the plan again.",
        ],
      };
    }
    throw e;
  }
  return {
    ok: true,
    applied: plan.length,
    uncovered: findGaps(applyPlan(schedule, plan)).length,
  };
}
