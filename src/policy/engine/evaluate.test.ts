import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEligibility, checkOvertime, findMatchingRules } from "./evaluate";
import type { Rule } from "@/policy/types";
import type { EligibilityFacts, OvertimeFacts } from "@/policy/facts";

type F = { a: number; b: boolean };
const rule = (id: string, when: Rule<F, "x">["when"]): Rule<F, "x"> => ({
  id,
  label: id,
  outcome: "x",
  when,
});

test("a rule applies only when all its conditions hold", () => {
  const rules = [
    rule("both", [
      { fact: "a", op: "gt", value: 1 },
      { fact: "b", op: "eq", value: true },
    ]),
    rule("none", []),
  ];
  assert.deepEqual(
    findMatchingRules(rules, { a: 2, b: false }).map((r) => r.id),
    ["none"],
  );
  assert.deepEqual(
    findMatchingRules(rules, { a: 2, b: true }).map((r) => r.id),
    ["both", "none"],
  );
});

test("each comparison treats its boundary correctly", () => {
  const ids = (op: "lt" | "lte" | "gt" | "gte") =>
    findMatchingRules([rule(op, [{ fact: "a", op, value: 5 }])], {
      a: 5,
      b: false,
    }).length;
  assert.deepEqual(
    [ids("lt"), ids("lte"), ids("gt"), ids("gte")],
    [0, 1, 0, 1],
  );
});

const clear: EligibilityFacts = {
  onLeave: false,
  alreadyBooked: false,
  restHours: 12,
  stationStatus: "qualified",
  employmentType: "full_time",
};

function result(facts: Partial<EligibilityFacts>) {
  const v = checkEligibility({ ...clear, ...facts });
  return { status: v.status, ids: v.reasons.map((r) => r.id) };
}

test("nothing in the way means ok", () => {
  assert.deepEqual(result({}), { status: "ok", ids: [] });
});

test("each hard rule blocks", () => {
  assert.deepEqual(result({ onLeave: true }), {
    status: "blocked",
    ids: ["on_leave"],
  });
  assert.deepEqual(result({ alreadyBooked: true }), {
    status: "blocked",
    ids: ["already_booked"],
  });
  assert.deepEqual(result({ restHours: 7.5 }), {
    status: "blocked",
    ids: ["min_rest"],
  });
  assert.deepEqual(result({ stationStatus: "unknown" }), {
    status: "blocked",
    ids: ["station_unknown"],
  });
});

test("each approval rule needs approval", () => {
  assert.deepEqual(result({ stationStatus: "excluded" }), {
    status: "needs_approval",
    ids: ["station_excluded"],
  });
  assert.deepEqual(result({ employmentType: "student" }), {
    status: "needs_approval",
    ids: ["student_approval"],
  });
});

test("exactly 8 hours of rest is allowed", () => {
  assert.deepEqual(result({ restHours: 8 }), { status: "ok", ids: [] });
});

test("blocked wins over needs approval and every reason is listed", () => {
  assert.deepEqual(
    result({
      restHours: 2,
      stationStatus: "excluded",
      employmentType: "student",
    }),
    {
      status: "blocked",
      ids: ["min_rest", "station_excluded", "student_approval"],
    },
  );
});

const base: OvertimeFacts = {
  weekHours: 30,
  periodShifts: 5,
  employmentType: "full_time",
};

test("up to 40 hours is regular time", () => {
  assert.deepEqual(checkOvertime({ ...base, weekHours: 40 }), {
    overtime: false,
    reasons: [],
  });
});

test("over 40 hours is overtime and says why", () => {
  const r = checkOvertime({ ...base, weekHours: 40.5 });
  assert.equal(r.overtime, true);
  assert.deepEqual(
    r.reasons.map((x) => x.id),
    ["overtime_week"],
  );
});

test("weekly hours also make a part-timer overtime", () => {
  const r = checkOvertime({
    ...base,
    employmentType: "part_time",
    weekHours: 45,
  });
  assert.deepEqual(
    r.reasons.map((x) => x.id),
    ["overtime_week"],
  );
});

test("a part-timer over both limits gets both reasons", () => {
  const r = checkOvertime({
    ...base,
    employmentType: "part_time",
    weekHours: 45,
    periodShifts: 11,
  });
  assert.deepEqual(
    r.reasons.map((x) => x.id),
    ["overtime_week", "part_time_period"],
  );
});

test("a part-timer is overtime from their 11th shift in the period", () => {
  const part = { ...base, employmentType: "part_time" } as const;
  assert.equal(checkOvertime({ ...part, periodShifts: 10 }).overtime, false);
  const r = checkOvertime({ ...part, periodShifts: 11 });
  assert.equal(r.overtime, true);
  assert.deepEqual(
    r.reasons.map((x) => x.id),
    ["part_time_period"],
  );
});

test("shifts per period do not make anyone else overtime", () => {
  assert.equal(checkOvertime({ ...base, periodShifts: 20 }).overtime, false);
});
