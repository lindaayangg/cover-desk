import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyPlan,
  planCover,
  planShiftDelete,
  planIndex,
  type Operation,
} from "./plan";
import { findGaps } from "@/domain/cover/gaps";
import type { Schedule } from "@/types/schedule";

const schedule: Schedule = {
  start: "2026-12-05",
  end: "2026-12-11",
  staff: [],
  stations: [],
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

const slot = (startDate: string) => ({ shiftTypeId: 1, startDate });

const assign: Operation = {
  kind: "assign_shift",
  staffId: 3,
  target: slot("2026-12-08"),
};

const fill = (shiftId: number, staffId: number): Operation => ({
  kind: "assign_shift",
  staffId,
  target: { shiftId },
});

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

test("unassigning a shift keeps it open, and an open shift is a gap", () => {
  assert.deepEqual(findGaps(schedule), []);
  const next = applyPlan(schedule, [{ kind: "unassign_shift", shiftId: 1 }]);
  assert.equal(next.shifts[0].staffId, null);
  assert.deepEqual(
    findGaps(next).map((g) => [g.shift.id, g.leave]),
    [[1, null]],
  );
});

test("covering an open shift fills it", () => {
  const next = applyPlan(schedule, [
    { kind: "unassign_shift", shiftId: 1 },
    fill(1, 3),
  ]);
  assert.equal(next.shifts[0].staffId, 3);
  assert.deepEqual(findGaps(next), []);
});

test("an assigned shift on a leave day is a gap", () => {
  const next = applyPlan(schedule, [
    { ...assign, staffId: 2, target: slot("2026-12-06") },
  ]);
  assert.deepEqual(
    findGaps(next).map((g) => g.shift.id),
    [-1],
  );
});

test("assigning to an existing shift moves it and resolves its gap", () => {
  const withLeave = applyPlan(schedule, [add]);
  assert.equal(findGaps(withLeave).length, 1);
  const next = applyPlan(schedule, [add, fill(1, 3)]);
  assert.equal(next.shifts[0].staffId, 3);
  assert.deepEqual(findGaps(next), []);
});

test("covering a saved shift assigns someone to that shift", () => {
  assert.deepEqual(planCover([add], schedule.shifts[0], 3), [add, fill(1, 3)]);
});

test("covering a planned shift swaps it in place so later ids hold", () => {
  const plan: Operation[] = [
    { ...assign, staffId: 2 },
    add,
    { ...assign, staffId: 2, target: slot("2026-12-09") },
  ];
  const planned = applyPlan(schedule, plan).shifts.find((s) => s.id === -1)!;
  const next = planCover(plan, planned, 3);
  assert.equal(next.length, 3);
  assert.deepEqual(next[0], {
    ...assign,
    staffId: 3,
    target: slot("2026-12-08"),
  });
  assert.deepEqual(next.slice(1), plan.slice(1));
});

test("deleting a shift drops the slot and leaves no gap", () => {
  const next = applyPlan(schedule, [add, { kind: "delete_shift", shiftId: 1 }]);
  assert.deepEqual(next.shifts, []);
  assert.deepEqual(findGaps(next), []);
});

test("deleting a real shift adds an operation, a planned one removes it", () => {
  assert.deepEqual(planShiftDelete([add], schedule.shifts[0]), [
    add,
    { kind: "delete_shift", shiftId: 1 },
  ]);
  const plan: Operation[] = [assign, add];
  const planned = applyPlan(schedule, plan).shifts.find((s) => s.id === -1)!;
  assert.deepEqual(planShiftDelete(plan, planned), [add]);
});
