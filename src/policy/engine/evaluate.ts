import { eligibilityRules } from "../rules/eligibility";
import { overtimeRules } from "../rules/overtime";
import type { EligibilityFacts, OvertimeFacts } from "../facts";
import type { Condition, Eligibility, Overtime, Rule } from "../types";

function isMet<F>(condition: Condition<F>, facts: F) {
  const actual = facts[condition.fact];
  const { op, value } = condition;
  switch (op) {
    case "eq":
      return actual === value;
    case "lt":
      return (actual as number) < (value as number);
    case "lte":
      return (actual as number) <= (value as number);
    case "gt":
      return (actual as number) > (value as number);
    case "gte":
      return (actual as number) >= (value as number);
  }
}

export function findMatchingRules<F, Outcome extends string>(
  rules: Rule<F, Outcome>[],
  facts: F,
) {
  return rules.filter((rule) =>
    rule.when.every((condition) => isMet(condition, facts)),
  );
}

export function checkEligibility(facts: EligibilityFacts): Eligibility {
  const reasons = findMatchingRules(eligibilityRules, facts);
  const status = reasons.some((r) => r.outcome === "blocked")
    ? "blocked"
    : reasons.length
      ? "needs_approval"
      : "ok";
  return { status, reasons };
}

export function checkOvertime(facts: OvertimeFacts): Overtime {
  const reasons = findMatchingRules(overtimeRules, facts);
  return { applies: reasons.length > 0, reasons };
}
