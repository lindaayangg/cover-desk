import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasStationRecord,
  overlappingShifts,
  rankCandidates,
  type Ranking,
} from "./candidates";
import type { Schedule, Shift } from "@/types/schedule";

const day = (id: number, staffId: number | null, startDate: string): Shift => ({
  id,
  staffId,
  shiftTypeId: 1,
  startDate,
});

const schedule: Schedule = {
  start: "2026-12-05",
  end: "2026-12-18",
  staff: [
    { id: 1, name: "Away", employmentType: "full_time" },
    { id: 2, name: "Zed Regular", employmentType: "full_time" },
    { id: 3, name: "Amy Student", employmentType: "student" },
    { id: 4, name: "Ben Busy", employmentType: "full_time" },
    { id: 5, name: "Cal Unknown", employmentType: "full_time" },
    { id: 6, name: "Fay Leave", employmentType: "full_time" },
  ],
  shiftTypes: [
    {
      id: 1,
      code: "CT-1",
      stationCode: "CT",
      dayType: "weekday",
      startTime: "08:00:00",
      lengthMinutes: 480,
      breaks: [],
    },
  ],
  stations: [
    { code: "CT", openDays: "all", priority: 1 },
    { code: "MAM", openDays: "all", priority: 2 },
  ],
  staffStations: [1, 2, 3, 4, 6].map((staffId) => ({
    staffId,
    stationCode: "CT",
    status: "qualified" as const,
  })),
  // Away's shift is the one to cover. Ben already works five days that week,
  // so one more is over 40 hours.
  shifts: [
    day(1, 1, "2026-12-10"),
    ...[5, 6, 7, 8, 9].map((d) => day(d, 4, `2026-12-0${d}`)),
  ],
  borderShifts: [],
  leave: [
    {
      id: 1,
      staffId: 6,
      type: "vacation",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
    },
  ],
};

const target = { shiftId: 1 };
const rank = (s: Schedule = schedule) => rankCandidates(s, target, 1);
const everyone = ({ eligible, blocked }: Ranking) => [...eligible, ...blocked];

test("regular time ranks before overtime, then approval", () => {
  assert.deepEqual(
    rank().eligible.map((c) => [
      c.staff.name,
      c.eligibility.status,
      c.overtime.applies,
    ]),
    [
      ["Zed Regular", "ok", false],
      ["Ben Busy", "ok", true],
      ["Amy Student", "needs_approval", false],
    ],
  );
});

test("people who cannot cover are listed apart, by name", () => {
  assert.deepEqual(
    rank().blocked.map((c) => c.staff.name),
    ["Cal Unknown", "Fay Leave"],
  );
});

test("the person being replaced is never a candidate", () => {
  assert.ok(everyone(rank()).every((c) => c.staff.id !== 1));
});

test("blocked candidates say why", () => {
  const unknown = rank().blocked.find((c) => c.staff.name === "Cal Unknown")!;
  assert.deepEqual(
    unknown.eligibility.reasons.map((r) => r.id),
    ["station_unknown"],
  );
});

test("someone already on the shift is not double-booked by it", () => {
  const withZed = {
    ...schedule,
    shifts: schedule.shifts.map((s) => (s.id === 1 ? { ...s, staffId: 2 } : s)),
  };
  const zed = rankCandidates(withZed, target, null).eligible.find(
    (c) => c.staff.name === "Zed Regular",
  );
  assert.equal(zed?.eligibility.status, "ok");
});

test("an open shift has candidates too", () => {
  const open = {
    ...schedule,
    shifts: schedule.shifts.map((s) =>
      s.id === 1 ? { ...s, staffId: null } : s,
    ),
  };
  const ranked = rankCandidates(open, target, null);
  assert.equal(ranked.eligible[0].staff.name, "Away");
  assert.equal(everyone(ranked).length, schedule.staff.length);
});

test("a new slot with no shift row works the same way", () => {
  const ranked = rankCandidates(
    schedule,
    { shiftTypeId: 1, startDate: "2026-12-08" },
    null,
  );
  const ben = ranked.blocked.find((c) => c.staff.name === "Ben Busy");
  assert.ok(ben, "already booked that day");
});

test("a station counts as recorded for qualified and excluded, not for missing", () => {
  const [, zed, , , cal] = schedule.staff;
  const withExcluded: Schedule = {
    ...schedule,
    staffStations: [
      ...schedule.staffStations,
      { staffId: 5, stationCode: "MRI", status: "excluded" },
    ],
  };
  assert.equal(hasStationRecord(schedule, zed, "CT"), true);
  assert.equal(hasStationRecord(schedule, zed, "MRI"), false);
  assert.equal(hasStationRecord(schedule, cal, "CT"), false);
  assert.equal(hasStationRecord(withExcluded, cal, "MRI"), true);
});

test("overlapping shifts names the shift that is in the way", () => {
  const ben = schedule.staff[3];
  const clashes = overlappingShifts(schedule, ben, {
    shiftTypeId: 1,
    startDate: "2026-12-05",
  });
  assert.deepEqual(
    clashes.map((c) => [c.startDate, c.shiftType.code]),
    [["2026-12-05", "CT-1"]],
  );
});

test("a free day and a touching shift have no overlaps", () => {
  const ben = schedule.staff[3];
  assert.deepEqual(
    overlappingShifts(schedule, ben, {
      shiftTypeId: 1,
      startDate: "2026-12-12",
    }),
    [],
  );
});

const ct = schedule.shiftTypes[0];
const mam = { ...ct, id: 2, code: "MAM-1", stationCode: "MAM" };
const record = (staffId: number, stationCode: string) => ({
  staffId,
  stationCode,
  status: "qualified" as const,
});

// Two open shifts at the same time. Kim can do both, Lee only CT.
const twoGaps: Schedule = {
  ...schedule,
  staff: [
    { id: 1, name: "Kim", employmentType: "full_time" },
    { id: 2, name: "Lee", employmentType: "casual" },
  ],
  shiftTypes: [ct, mam],
  staffStations: [record(1, "CT"), record(1, "MAM"), record(2, "CT")],
  shifts: [
    { id: 1, staffId: null, shiftTypeId: 2, startDate: "2026-12-10" },
    { id: 2, staffId: null, shiftTypeId: 1, startDate: "2026-12-10" },
  ],
  leave: [],
};

test("the only cover for another gap is ranked below someone free", () => {
  const { eligible } = rankCandidates(twoGaps, { shiftId: 2 }, null);
  assert.deepEqual(
    eligible.map((c) => [c.staff.name, c.neededFor?.id ?? null]),
    [
      ["Lee", null],
      ["Kim", 1],
    ],
  );
});
