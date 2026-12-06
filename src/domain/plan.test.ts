import assert from "node:assert/strict";
import { test } from "node:test";
import { applyPlan, planIndex, type Operation } from "./plan";
import { findGaps } from "./gaps";
import type { Schedule } from "@/types/schedule";

const schedule: Schedule = {
  start: "2026-12-05",
  end: "2026-12-11",
  staff: [],
  staffStations: [],
  shiftTypes: [],
  shifts: [{ id: 1, staffId: 1, shiftTypeId: 1, startDate: "2026-12-06" }],
  borderShifts: [],
  leave: [
    {
      id: 7,
      staffId: 2,
      type: "vacation",
      startDate: "2026-12-06",
      endDate: "2026-12-06",
    },
  ],
};

const add: Operation = {
  kind: "add_leave",
  staffId: 1,
  type: "paid_sick",
  startDate: "2026-12-06",
  endDate: "2026-12-07",
};

test("an empty plan leaves the schedule as it is", () => {
  assert.deepEqual(applyPlan(schedule, []), schedule);
});

test("planned leave appears with a negative id and creates a gap", () => {
  const next = applyPlan(schedule, [add]);
  assert.deepEqual(
    next.leave.map((l) => l.id),
    [7, -1],
  );
  assert.deepEqual(
    findGaps(next).map((g) => g.shift.id),
    [1],
  );
});

test("only planned leave maps back to its operation", () => {
  const next = applyPlan(schedule, [{ kind: "remove_leave", leaveId: 7 }, add]);
  const planned = next.leave.find((l) => l.id < 0)!;
  assert.equal(planIndex(planned), 1);
  assert.equal(planIndex(schedule.leave[0]), null);
});

test("removing existing leave takes it out", () => {
  const next = applyPlan(schedule, [{ kind: "remove_leave", leaveId: 7 }]);
  assert.deepEqual(next.leave, []);
});

test("the original schedule is not changed", () => {
  applyPlan(schedule, [add, { kind: "remove_leave", leaveId: 7 }]);
  assert.equal(schedule.leave.length, 1);
  assert.equal(schedule.shifts.length, 1);
});

const assign: Operation = {
  kind: "assign_shift",
  staffId: 3,
  shiftTypeId: 1,
  startDate: "2026-12-08",
};

test("an assigned shift appears with a negative id and no extra fields", () => {
  const next = applyPlan(schedule, [add, assign]);
  assert.deepEqual(next.shifts.at(-1), {
    id: -2,
    staffId: 3,
    shiftTypeId: 1,
    startDate: "2026-12-08",
  });
  assert.equal(planIndex(next.shifts.at(-1)!), 1);
});

test("removing a shift takes it out and resolves its gap", () => {
  const withLeave = applyPlan(schedule, [add]);
  assert.equal(findGaps(withLeave).length, 1);
  const next = applyPlan(schedule, [add, { kind: "remove_shift", shiftId: 1 }]);
  assert.deepEqual(next.shifts, []);
  assert.deepEqual(findGaps(next), []);
});

test("an assigned shift on a leave day is a gap", () => {
  const next = applyPlan(schedule, [
    { ...assign, staffId: 2, startDate: "2026-12-06" },
  ]);
  assert.deepEqual(
    findGaps(next).map((g) => g.shift.id),
    [-1],
  );
});
