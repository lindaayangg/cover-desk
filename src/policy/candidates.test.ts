import assert from "node:assert/strict";
import { test } from "node:test";
import { computeCandidates } from "./candidates";
import type { Schedule } from "@/types/schedule";

const person = (
  id: number,
  name: string,
  employmentType: Schedule["staff"][number]["employmentType"] = "full_time",
) => ({ id, name, employmentType });

const qualified = (staffId: number) => ({
  staffId,
  stationCode: "CT",
  status: "qualified" as const,
});

// Mon 2026-12-07 CT-1 is Zed's shift and Zed is on leave. The week runs Sat-Fri.
const weekdays = ["2026-12-05", "2026-12-06", "2026-12-08", "2026-12-09"];

const schedule: Schedule = {
  start: "2026-12-05",
  end: "2026-12-18",
  staff: [
    person(1, "Zed Test"),
    person(2, "Ann Test"),
    person(3, "Cy Test"),
    person(4, "Bo Test"),
    person(5, "Di Test"),
    person(6, "Ed Test", "student"),
    person(7, "Fay Test"),
  ],
  staffStations: [2, 3, 4, 6, 7].map(qualified),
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
    { id: 1, staffId: 1, shiftTypeId: 1, startDate: "2026-12-07" },
    ...[...weekdays, "2026-12-10"].map((startDate, i) => ({
      id: 10 + i,
      staffId: 2,
      shiftTypeId: 1,
      startDate,
    })),
  ],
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
      staffId: 7,
      type: "vacation",
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    },
  ],
};

const names = (s: Schedule) =>
  computeCandidates(s, { shiftId: 1 }).map((c) => c.staff.name);

test("regular time comes before overtime, then by name", () => {
  const ranked = computeCandidates(schedule, { shiftId: 1 });
  assert.deepEqual(
    ranked.map((c) => [c.staff.name, c.overtimeReasons.length > 0]),
    [
      ["Bo Test", false],
      ["Cy Test", false],
      ["Ann Test", true],
    ],
  );
  assert.equal(ranked[2].overtimeReasons[0].id, "overtime_week");
});

test("anyone blocked or needing approval is left out", () => {
  const all = names(schedule);
  assert.ok(!all.includes("Zed Test"), "owner is on leave");
  assert.ok(!all.includes("Fay Test"), "on leave");
  assert.ok(!all.includes("Di Test"), "no station record");
  assert.ok(!all.includes("Ed Test"), "student needs approval");
});

test("the shift being filled is not double-booking its own assignee", () => {
  const withBo = {
    ...schedule,
    shifts: schedule.shifts.map((s) => (s.id === 1 ? { ...s, staffId: 4 } : s)),
  };
  assert.ok(names(withBo).includes("Bo Test"));
});

test("an open shift has candidates too", () => {
  const open = {
    ...schedule,
    shifts: schedule.shifts.map((s) =>
      s.id === 1 ? { ...s, staffId: null } : s,
    ),
  };
  assert.deepEqual(names(open), ["Bo Test", "Cy Test", "Ann Test"]);
});

test("a new slot with no shift row works the same way", () => {
  const ranked = computeCandidates(schedule, {
    shiftTypeId: 1,
    startDate: "2026-12-08",
  });
  assert.ok(!ranked.some((c) => c.staff.name === "Ann Test"), "already booked");
});
