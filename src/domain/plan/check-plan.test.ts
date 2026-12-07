import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPlan, computeValidPlan } from "./check-plan";
import { applyPlan, type Operation } from "./plan";
import type { Schedule } from "@/types/schedule";

const person = (
  id: number,
  name: string,
  employmentType: Schedule["staff"][number]["employmentType"] = "full_time",
) => ({ id, name, employmentType });

const schedule: Schedule = {
  start: "2026-12-05",
  end: "2026-12-18",
  staff: [
    person(1, "Zed Test"),
    person(2, "Ann Test"),
    person(3, "Bo Test"),
    person(4, "Ed Test", "student"),
  ],
  stations: [],
  staffStations: [1, 2, 3, 4].map((staffId) => ({
    staffId,
    stationCode: "CT",
    status: "qualified" as const,
  })),
  shiftTypes: [
    {
      id: 1,
      code: "CT-1",
      stationCode: "CT",
      dayType: "weekday",
      startTime: "07:00",
      lengthMinutes: 480,
      breaks: [],
    },
  ],
  shifts: [{ id: 1, staffId: 1, shiftTypeId: 1, startDate: "2026-12-07" }],
  borderShifts: [],
  leave: [
    {
      id: 1,
      staffId: 1,
      type: "vacation",
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    },
    {
      id: 2,
      staffId: 2,
      type: "vacation",
      startDate: "2026-12-08",
      endDate: "2026-12-08",
    },
  ],
};

const fill = (shiftId: number, staffId: number): Operation => ({
  kind: "assign_shift",
  staffId,
  target: { shiftId },
});
const book = (staffId: number, startDate: string): Operation => ({
  kind: "assign_shift",
  staffId,
  target: { shiftTypeId: 1, startDate },
});

test("a sensible plan has no problems", () => {
  assert.deepEqual(
    checkPlan(schedule, [fill(1, 3), book(3, "2026-12-09")]),
    [],
  );
});

test("leaving a shift uncovered is not an error", () => {
  assert.deepEqual(
    checkPlan(schedule, [{ kind: "unassign_shift", shiftId: 1 }]),
    [],
  );
});

test("someone blocked from a shift cannot be put on it", () => {
  assert.deepEqual(checkPlan(schedule, [book(2, "2026-12-08")]), [
    "Action 1: Ann Test cannot take CT-1 on 2026-12-08: On leave",
  ]);
});

test("each action sees the ones before it", () => {
  assert.deepEqual(
    checkPlan(schedule, [book(3, "2026-12-09"), book(3, "2026-12-09")]),
    [
      "Action 2: Bo Test cannot take CT-1 on 2026-12-09: Overlaps a shift they already work",
    ],
  );
});

test("approval-only cases pass, because approving the plan is the approval", () => {
  assert.deepEqual(checkPlan(schedule, [fill(1, 4)]), []);
});

test("references to things that do not exist are rejected", () => {
  const errors = checkPlan(schedule, [
    { kind: "remove_leave", leaveId: 99 },
    { kind: "delete_shift", shiftId: 99 },
    fill(99, 3),
    fill(1, 99),
    {
      kind: "assign_shift",
      staffId: 3,
      target: { shiftTypeId: 9, startDate: "2026-12-09" },
    },
    {
      kind: "add_leave",
      staffId: 99,
      type: "vacation",
      startDate: "2026-12-09",
      endDate: "2026-12-09",
    },
  ]);
  assert.equal(errors.length, 6);
  assert.ok(errors.every((e, i) => e.startsWith(`Action ${i + 1}: `)));
});

test("an operation on something an earlier action removed is rejected", () => {
  assert.deepEqual(
    checkPlan(schedule, [
      { kind: "delete_shift", shiftId: 1 },
      { kind: "unassign_shift", shiftId: 1 },
    ]),
    ["Action 2: that shift is not in this pay period, or was already removed"],
  );
});

test("dates outside the pay period are rejected", () => {
  assert.equal(checkPlan(schedule, [book(3, "2026-12-30")]).length, 1);
  assert.equal(
    checkPlan(schedule, [
      {
        kind: "add_leave",
        staffId: 3,
        type: "vacation",
        startDate: "2026-12-30",
        endDate: "2026-12-31",
      },
    ]).length,
    1,
  );
});

test("a shift someone is still working cannot be taken without unassigning it", () => {
  const covered = { ...schedule, leave: [] };
  assert.deepEqual(checkPlan(covered, [fill(1, 3)]), [
    "Action 1: that shift is already covered; unassign it first",
  ]);
  assert.deepEqual(
    checkPlan(covered, [{ kind: "unassign_shift", shiftId: 1 }, fill(1, 3)]),
    [],
  );
});

test("a new shift must match the day type of its date", () => {
  assert.deepEqual(checkPlan(schedule, [book(3, "2026-12-12")]), [
    "Action 1: CT-1 is a weekday shift, not for 2026-12-12",
  ]);
  assert.deepEqual(checkPlan(schedule, [book(3, "2026-12-11")]), []);
});

test("leave that overlaps leave they already have is refused", () => {
  const add = (startDate: string, endDate: string): Operation => ({
    kind: "add_leave",
    staffId: 2,
    type: "paid_sick",
    startDate,
    endDate,
  });
  const overlapping =
    "Action 2: Ann Test already has leave on some of those days";
  assert.deepEqual(
    checkPlan(schedule, [
      add("2026-12-15", "2026-12-16"),
      add("2026-12-14", "2026-12-15"),
    ]),
    [overlapping],
  );
  assert.deepEqual(
    checkPlan(schedule, [
      add("2026-12-15", "2026-12-16"),
      add("2026-12-17", "2026-12-17"),
    ]),
    [],
  );
});

test("a reload keeps only the actions that were not saved yet", () => {
  const saved: Operation = {
    kind: "add_leave",
    staffId: 2,
    type: "paid_sick",
    startDate: "2026-12-15",
    endDate: "2026-12-15",
  };
  const unsaved: Operation = { ...saved, staffId: 3 };
  const { kept, dropped } = computeValidPlan(applyPlan(schedule, [saved]), [
    saved,
    unsaved,
  ]);
  assert.deepEqual(kept, [unsaved]);
  assert.deepEqual(
    dropped.map((d) => d.operation),
    [saved],
  );
});

test("unassigning a shift nobody is on is refused", () => {
  const unassign: Operation = { kind: "unassign_shift", shiftId: 1 };
  assert.deepEqual(checkPlan(schedule, [unassign, unassign]), [
    "Action 2: nobody is on that shift",
  ]);
});
