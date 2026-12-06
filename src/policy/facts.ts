import type { Target } from "@/domain/plan";
import { buildContext } from "./context";
import { registry } from "./registry";
import { ELIGIBILITY_FACTS, OVERTIME_FACTS } from "./types";
import type { EligibilityFacts, Facts, OvertimeFacts } from "./types";
import type { Schedule, Staff } from "@/types/schedule";

function compute<K extends keyof Facts>(
  keys: readonly K[],
  schedule: Schedule,
  candidate: Staff,
  target: Target,
) {
  const context = buildContext(schedule, candidate, target);
  return Object.fromEntries(
    keys.map((key) => [key, registry[key](context)]),
  ) as Pick<Facts, K>;
}

export const eligibilityFacts = (
  schedule: Schedule,
  candidate: Staff,
  target: Target,
): EligibilityFacts => compute(ELIGIBILITY_FACTS, schedule, candidate, target);

export const overtimeFacts = (
  schedule: Schedule,
  candidate: Staff,
  target: Target,
): OvertimeFacts => compute(OVERTIME_FACTS, schedule, candidate, target);
