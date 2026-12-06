import type { Target } from "@/domain/plan";
import { checkEligibility, checkOvertime } from "./evaluate";
import { computeEligibilityFacts, computeOvertimeFacts } from "./facts";
import type { OvertimeRule } from "./types";
import type { Schedule, Staff } from "@/types/schedule";

export type Candidate = {
  staff: Staff;
  // Why covering would put them into overtime; empty means regular time.
  overtimeReasons: OvertimeRule[];
};

// Everyone who may cover the shift, regular time before overtime, then by name.
export function computeCandidates(
  schedule: Schedule,
  target: Target,
): Candidate[] {
  return schedule.staff
    .filter(
      (staff) =>
        checkEligibility(computeEligibilityFacts(schedule, staff, target))
          .status === "ok",
    )
    .map((staff) => ({
      staff,
      overtimeReasons: checkOvertime(
        computeOvertimeFacts(schedule, staff, target),
      ).reasons,
    }))
    .sort(
      (a, b) =>
        Number(a.overtimeReasons.length > 0) -
          Number(b.overtimeReasons.length > 0) ||
        a.staff.name.localeCompare(b.staff.name),
    );
}
