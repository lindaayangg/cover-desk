import type { Target } from "@/domain/plan/plan";
import { overlaps } from "@/domain/time/interval";
import { buildContext } from "@/policy/context";
import { checkEligibility, checkOvertime } from "@/policy/engine/evaluate";
import { computeEligibilityFacts, computeOvertimeFacts } from "@/policy/facts";
import type { Eligibility, Overtime } from "@/policy/types";
import type { Schedule, Staff } from "@/types/schedule";

export type Assessment = { eligibility: Eligibility; overtime: Overtime };

export type Candidate = Assessment & { staff: Staff };

// Whether anything is recorded about this person and station, qualified or
// excluded. Shifts at a station with no record are not offered at all.
export function hasStationRecord(
  schedule: Schedule,
  staff: Staff,
  stationCode: string,
) {
  return schedule.staffStations.some(
    (q) => q.staffId === staff.id && q.stationCode === stationCode,
  );
}

// The person's existing shifts that run at the same time as the target, so the
// manager can see which one is in the way.
export function overlappingShifts(
  schedule: Schedule,
  staff: Staff,
  target: Target,
) {
  const context = buildContext(schedule, staff, target);
  return context.existingShifts.filter((s) =>
    overlaps(s.interval, context.target.interval),
  );
}

// Overtime only matters for people who can cover at all.
export function assess(
  schedule: Schedule,
  staff: Staff,
  target: Target,
): Assessment {
  const eligibility = checkEligibility(
    computeEligibilityFacts(schedule, staff, target),
  );
  const overtime =
    eligibility.status === "blocked"
      ? { overtime: false, reasons: [] }
      : checkOvertime(computeOvertimeFacts(schedule, staff, target));
  return { eligibility, overtime };
}

// Regular time before overtime, no approval before approval, blocked last.
export function tier({ eligibility, overtime }: Assessment) {
  if (eligibility.status === "blocked") return 4;
  return (overtime.overtime ? 2 : 0) + (eligibility.status === "ok" ? 0 : 1);
}

// Everyone except the current owner, best cover first, then by name. Blocked
// people come last so the manager can see why they are out.
export function rankCandidates(
  schedule: Schedule,
  target: Target,
  excludeStaffId: number | null,
): Candidate[] {
  return schedule.staff
    .filter((s) => s.id !== excludeStaffId)
    .map((staff) => ({ staff, ...assess(schedule, staff, target) }))
    .sort(
      (a, b) => tier(a) - tier(b) || a.staff.name.localeCompare(b.staff.name),
    );
}
