import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGrid } from "./schedule-grid";
import type { Schedule } from "@/types/schedule";

const schedule: Schedule = {
  start: "2026-12-05",
  end: "2026-12-07",
  staff: [
    { id: 1, name: "Ann Test", employmentType: "full_time" },
    { id: 2, name: "Bo Test", employmentType: "part_time" },
  ],
  staffStations: [],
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
  shifts: [
    { id: 1, staffId: 1, shiftTypeId: 1, startDate: "2026-12-05" },
    { id: 2, staffId: 1, shiftTypeId: 1, startDate: "2026-12-06" },
  ],
  borderShifts: [
    { id: 3, staffId: 2, shiftTypeId: 1, startDate: "2026-12-04" },
  ],
  leave: [
    {
      id: 1,
      staffId: 1,
      type: "vacation",
      startDate: "2026-12-06",
      endDate: "2026-12-07",
    },
  ],
};

test("one row per person and one cell per day", () => {
  const grid = buildGrid(schedule);
  assert.deepEqual(grid.days, ["2026-12-05", "2026-12-06", "2026-12-07"]);
  assert.deepEqual(
    grid.rows.map((r) => [r.staff.name, r.cells.length]),
    [
      ["Ann Test", 3],
      ["Bo Test", 3],
    ],
  );
});

test("cells carry shift codes and leave", () => {
  const [ann] = buildGrid(schedule).rows;
  assert.deepEqual(
    ann.cells.map((c) => c.shifts),
    [[{ id: 1, code: "CT-1" }], [{ id: 2, code: "CT-1" }], []],
  );
  assert.deepEqual(
    ann.cells.map((c) => c.leave?.id ?? null),
    [null, 1, 1],
  );
});

test("shifts nobody is on are listed by day", () => {
  const withOpen: Schedule = {
    ...schedule,
    shifts: [
      ...schedule.shifts,
      { id: 9, staffId: null, shiftTypeId: 1, startDate: "2026-12-07" },
    ],
  };
  const grid = buildGrid(withOpen);
  assert.deepEqual(grid.open, [[], [], [{ id: 9, code: "CT-1" }]]);
  assert.ok(
    grid.rows.every((r) =>
      r.cells.every((c) => c.shifts.every((s) => s.id !== 9)),
    ),
  );
});

test("a shift on a day of leave is uncovered", () => {
  const [ann] = buildGrid(schedule).rows;
  assert.deepEqual(
    ann.cells.map((c) => c.uncovered),
    [false, true, false],
  );
});

test("shifts outside the period are not shown", () => {
  const bo = buildGrid(schedule).rows[1];
  assert.ok(bo.cells.every((c) => c.shifts.length === 0));
});
