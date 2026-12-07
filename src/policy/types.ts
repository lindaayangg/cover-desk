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

export type EligibilityRule = Rule<
  EligibilityFacts,
  "blocked" | "needs_approval"
>;

export type Eligibility = {
  status: "ok" | "blocked" | "needs_approval";
  reasons: EligibilityRule[];
};

export type OvertimeRule = Rule<OvertimeFacts, "overtime">;

export type Overtime = {
  applies: boolean;
  reasons: OvertimeRule[];
};

export type Assessment = { eligibility: Eligibility; overtime: Overtime };
