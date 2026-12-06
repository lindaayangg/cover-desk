import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePlan } from "./plan";

const operations = [
  {
    kind: "add_leave",
    staffId: 2,
    type: "vacation",
    startDate: "2026-12-08",
    endDate: "2026-12-09",
  },
  { kind: "remove_leave", leaveId: 4 },
  { kind: "unassign_shift", shiftId: 5 },
  { kind: "delete_shift", shiftId: 6 },
  { kind: "assign_shift", staffId: 3, target: { shiftId: 5 } },
  {
    kind: "assign_shift",
    staffId: 3,
    target: { shiftTypeId: 1, startDate: "2026-12-08" },
  },
];

test("accepts every kind of operation", () => {
  assert.deepEqual(parsePlan(operations), { ok: true, value: operations });
});

test("drops fields it does not know", () => {
  const r = parsePlan([{ kind: "delete_shift", shiftId: 6, extra: true }]);
  assert.deepEqual(r, {
    ok: true,
    value: [{ kind: "delete_shift", shiftId: 6 }],
  });
});

test("rejects anything but a non-empty list", () => {
  for (const bad of [undefined, null, {}, "plan", []]) {
    assert.equal(parsePlan(bad).ok, false);
  }
});

test("rejects an unknown kind and a non-object", () => {
  assert.deepEqual(parsePlan([{ kind: "teleport" }, 7]), {
    ok: false,
    errors: [
      "plan[0]: kind is not a known operation",
      "plan[1]: must be an object",
    ],
  });
});

test("rejects bad ids, targets and leave fields, naming the step", () => {
  const r = parsePlan([
    { kind: "remove_leave", leaveId: 0 },
    { kind: "assign_shift", staffId: 3, target: {} },
    { kind: "assign_shift", staffId: 3, target: { shiftId: "x" } },
    { kind: "assign_shift", staffId: 0, target: { shiftId: 1 } },
    {
      kind: "add_leave",
      staffId: 2,
      type: "holiday",
      startDate: "x",
      endDate: "y",
    },
  ]);
  assert.equal(r.ok, false);
  if (!r.ok) {
    for (let i = 0; i < 5; i++) {
      assert.ok(
        r.errors.some((e) => e.startsWith(`plan[${i}]: `)),
        `step ${i}`,
      );
    }
  }
});
