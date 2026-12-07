import { findGaps } from "./gaps";
import { applyPlan, type Target } from "@/domain/plan/plan";
import { overlaps } from "@/domain/time/interval";
import { buildContext } from "@/policy/context";
import { checkEligibility, checkOvertime } from "@/policy/engine/evaluate";
import {
  computeEligibilityFacts,
  computeOvertimeFacts,
  computeRankFacts,
} from "@/policy/facts";
import { compareFacts } from "@/policy/engine/rank";
import { candidateOrder } from "@/policy/rules/ranking";
import type { Assessment } from "@/policy/types";
import type { Schedule, Shift, Staff } from "@/types/schedule";

export type Candidate = Assessment & {
  staff: Staff;
  // Hours that week including this shift.
  weekHours: number;
  // The gap only they can cover, if taking this shift would rule them out.
  neededFor: Shift | null;
};

export type Ranking = { eligible: Candidate[]; blocked: Candidate[] };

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
      ? { applies: false, reasons: [] }
      : checkOvertime(computeOvertimeFacts(schedule, staff, target));
  return { eligibility, overtime };
}

export const canCover = (schedule: Schedule, staff: Staff, target: Target) =>
  assess(schedule, staff, target).eligibility.status !== "blocked";

/**
 * Finds who to hold back from the target shift because another gap depends on
 * them. For every other gap that exactly one person can cover, it tries giving
 * that person the target; if they can then no longer cover the gap, they are
 * listed. Gaps with a spare person are ignored.
 *
 * @returns staff id to the gap that would be left with nobody (only one is
 * kept per person).
 */
function findNeededElsewhere(schedule: Schedule, target: Target) {
  const needed = new Map<number, Shift>();
  for (const { shift } of findGaps(schedule)) {
    if ("shiftId" in target && shift.id === target.shiftId) continue;
    const gap = { shiftId: shift.id };
    const [only, ...others] = schedule.staff.filter((s) =>
      canCover(schedule, s, gap),
    );
    if (!only || others.length) continue;
    const after = applyPlan(schedule, [
      { kind: "assign_shift", staffId: only.id, target },
    ]);
    if (!canCover(after, only, gap)) needed.set(only.id, shift);
  }
  return needed;
}

/**
 * Sorts staff into who can cover the target shift and who cannot. `eligible`
 * is best first, by `candidateOrder` then name. `blocked` is by name, kept so
 * the manager can see why they are out. Nothing is changed.
 *
 * @param excludeStaffId the person being replaced, left out of the list.
 */
export function rankCandidates(
  schedule: Schedule,
  target: Target,
  excludeStaffId: number | null,
): Ranking {
  const needed = findNeededElsewhere(schedule, target);
  const people = schedule.staff
    .filter((s) => s.id !== excludeStaffId)
    .map((staff) => {
      const assessment = assess(schedule, staff, target);
      const neededFor = needed.get(staff.id) ?? null;
      const facts = computeRankFacts(
        schedule,
        staff,
        target,
        assessment,
        neededFor !== null,
      );
      const { weekHours } = facts;
      return {
        candidate: { staff, ...assessment, neededFor, weekHours },
        facts,
      };
    });

  type Person = (typeof people)[number];
  const isBlocked = (p: Person) => p.candidate.eligibility.status === "blocked";
  const compareNames = (a: Person, b: Person) =>
    a.candidate.staff.name.localeCompare(b.candidate.staff.name);

  return {
    eligible: people
      .filter((p) => !isBlocked(p))
      .sort(
        (a, b) =>
          compareFacts(candidateOrder, a.facts, b.facts) || compareNames(a, b),
      )
      .map((p) => p.candidate),
    blocked: people
      .filter(isBlocked)
      .sort(compareNames)
      .map((p) => p.candidate),
  };
}
