import type { EligibilityFacts, OvertimeFacts } from "./facts";

export type Condition<F> = {
  [K in keyof F]: {
    fact: K;
    op: "eq" | "lt" | "lte" | "gt" | "gte";
    value: F[K];
  };
}[keyof F];

export type Rule<F, Outcome extends string> = {
  id: string;
  label: string;
  // Every condition must hold for the rule to apply.
  when: Condition<F>[];
  outcome: Outcome;
};

// Step 1: may this person cover the shift at all?
export type EligibilityRule = Rule<
  EligibilityFacts,
  "blocked" | "needs_approval"
>;

export type Eligibility = {
  status: "ok" | "blocked" | "needs_approval";
  reasons: EligibilityRule[];
};

// Step 2, only for people who passed eligibility: would covering put them into
// overtime? Regular time ranks before overtime.
export type OvertimeRule = Rule<OvertimeFacts, "overtime">;

export type Overtime = {
  overtime: boolean;
  reasons: OvertimeRule[];
};
