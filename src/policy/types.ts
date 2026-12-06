import type { Staff } from "@/types/schedule";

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

// Every fact the rules can talk about; facts.ts has one function for each.
export type Facts = {
  onLeave: boolean;
  alreadyBooked: boolean;
  restHours: number;
  stationStatus: "qualified" | "excluded" | "unknown";
  // Hours in the week including this shift.
  weekHours: number;
  // Shifts in the schedule period including this shift.
  periodShifts: number;
  employmentType: Staff["employmentType"];
};

// Step 1: may this person cover the shift at all?
export const ELIGIBILITY_FACTS = [
  "onLeave",
  "alreadyBooked",
  "restHours",
  "stationStatus",
  "employmentType",
] as const;
export type EligibilityFacts = Pick<Facts, (typeof ELIGIBILITY_FACTS)[number]>;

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
export const OVERTIME_FACTS = [
  "weekHours",
  "periodShifts",
  "employmentType",
] as const;
export type OvertimeFacts = Pick<Facts, (typeof OVERTIME_FACTS)[number]>;

export type OvertimeRule = Rule<OvertimeFacts, "overtime">;

export type Overtime = {
  overtime: boolean;
  reasons: OvertimeRule[];
};
