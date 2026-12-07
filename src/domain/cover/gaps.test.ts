import assert from "node:assert/strict";
import { test } from "node:test";
import { findGaps, findLeave, sortGaps } from "./gaps";
import type { Leave, Schedule, Shift, ShiftType } from "@/types/schedule";

const leave = (
  id: number,
  staffId: number,
  startDate: string,
  endDate: string,
): Leave => ({ id, staffId, type: "vacation", startDate, endDate });

const base: Schedule = {
  start: "2026-12-05",
  end: "2026-12-11",
  staff: [],
  stations: [],
  staffStations: [],
  shiftTypes: [],
  shifts: [],
  borderShifts: [],
  leave: [],
};

const shift = (id: number, staffId: number, startDate: string) => ({
  id,
  staffId,
  shiftTypeId: 1,
  startDate,
});

test("findLeave includes both ends and ignores other people", () => {
  const rows = [leave(1, 1, "2026-12-06", "2026-12-07")];
  assert.equal(findLeave(rows, 1, "2026-12-05"), undefined);
  assert.equal(findLeave(rows, 1, "2026-12-06"), rows[0]);
  assert.equal(findLeave(rows, 1, "2026-12-07"), rows[0]);
  assert.equal(findLeave(rows, 1, "2026-12-08"), undefined);
  assert.equal(findLeave(rows, 2, "2026-12-06"), undefined);
});

test("no leave means no gaps", () => {
  assert.deepEqual(
    findGaps({ ...base, shifts: [shift(1, 1, "2026-12-05")] }),
    [],
  );
});

test("a shift on a leave day is a gap that names the leave", () => {
  const l = leave(1, 1, "2026-12-06", "2026-12-07");
  const s = shift(2, 1, "2026-12-06");
  assert.deepEqual(
    findGaps({
      ...base,
      shifts: [shift(1, 1, "2026-12-05"), s, shift(3, 2, "2026-12-06")],
      leave: [l],
    }),
    [{ shift: s, leave: l }],
  );
});

test("gaps are ordered by day, then shift id", () => {
  const ids = findGaps({
    ...base,
    shifts: [
      shift(5, 1, "2026-12-07"),
      shift(4, 2, "2026-12-06"),
      shift(3, 1, "2026-12-06"),
    ],
    leave: [
      leave(1, 1, "2026-12-06", "2026-12-07"),
      leave(2, 2, "2026-12-06", "2026-12-06"),
    ],
  }).map((g) => g.shift.id);
  assert.deepEqual(ids, [3, 4, 5]);
});

test("a shift nobody is on is a gap with no leave", () => {
  const open = {
    id: 1,
    staffId: null,
    shiftTypeId: 1,
    startDate: "2026-12-05",
  };
  assert.deepEqual(findGaps({ ...base, shifts: [open] }), [
    { shift: open, leave: null },
  ]);
});

test("border shifts are never gaps", () => {
  assert.deepEqual(
    findGaps({
      ...base,
      borderShifts: [shift(1, 1, "2026-12-04")],
      leave: [leave(1, 1, "2026-12-04", "2026-12-04")],
    }),
    [],
  );
});

const type = (id: number, stationCode: string): ShiftType => ({
  id,
  code: `${stationCode}-1`,
  stationCode,
  dayType: "weekday",
  startTime: "08:00:00",
  lengthMinutes: 480,
  breaks: [],
});

const openShift = (id: number, shiftTypeId: number): Shift => ({
  id,
  shiftTypeId,
  staffId: null,
  startDate: "2026-12-10",
});

const sameDay: Schedule = {
  start: "2026-12-05",
  end: "2026-12-18",
  staff: [],
  stations: [
    { code: "CT", openDays: "all", priority: 1 },
    { code: "MAM", openDays: "all", priority: 2 },
  ],
  staffStations: [],
  shiftTypes: [type(1, "CT"), type(2, "MAM")],
  shifts: [openShift(1, 2), openShift(2, 1)],
  borderShifts: [],
  leave: [],
};

test("on one date the more important station is filled first", () => {
  const gaps = sameDay.shifts.map((shift) => ({ shift, ownerId: null }));
  assert.deepEqual(
    sortGaps(sameDay, gaps).map((g) => g.shift.id),
    [2, 1],
  );
});
