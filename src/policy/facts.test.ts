import assert from "node:assert/strict";
import { test } from "node:test";
import { computeEligibilityFacts, computeOvertimeFacts } from "./facts";
import { ELIGIBILITY_FACTS, OVERTIME_FACTS } from "./facts";
import type { Schedule, ShiftType, Staff } from "@/types/schedule";

// Day shift 07:00-15:00 and night shift 19:00-07:00, both at station "ct".
const day: ShiftType = {
  id: 1,
  code: "ct-day",
  stationCode: "ct",
  dayType: "weekday",
  startTime: "07:00:00",
  lengthMinutes: 480,
  breaks: [],
};
const night: ShiftType = {
  id: 2,
  code: "ct-night",
  stationCode: "ct",
  dayType: "weekday",
  startTime: "19:00:00",
  lengthMinutes: 720,
  breaks: [],
};

// Shifts left uncovered by Cy: a day shift on the 25th and one on the 21st.
const targets = [
  { id: 1, staffId: 3, shiftTypeId: 1, startDate: "2026-11-25" },
  { id: 2, staffId: 3, shiftTypeId: 1, startDate: "2026-11-21" },
];

const ann: Staff = { id: 1, name: "Ann Test", employmentType: "full_time" };
const bo: Staff = { id: 2, name: "Bo Test", employmentType: "part_time" };
const cy: Staff = { id: 3, name: "Cy Absent", employmentType: "full_time" };

function schedule(extra: Partial<Schedule> = {}): Schedule {
  return {
    start: "2026-11-21",
    end: "2026-12-04",
    staff: [ann, bo, cy],
    stations: [],
    staffStations: [{ staffId: 1, stationCode: "ct", status: "qualified" }],
    shiftTypes: [day, night],
    borderShifts: [],
    leave: [],
    ...extra,
    shifts: [...targets, ...(extra.shifts ?? [])],
  };
}

let nextId = 100;
const booked = (staffId: number, shiftTypeId: number, startDate: string) => ({
  id: nextId++,
  staffId,
  shiftTypeId,
  startDate,
});
const target = { shiftId: 1 };

test("a free, qualified person has no obstacles", () => {
  assert.deepEqual(computeEligibilityFacts(schedule(), ann, target), {
    onLeave: false,
    alreadyBooked: false,
    restHours: Infinity,
    stationStatus: "qualified",
    employmentType: "full_time",
  });
});

test("leave covers the target's start date, both ends inclusive", () => {
  const leave = (startDate: string, endDate: string) =>
    schedule({
      leave: [{ id: 1, staffId: 1, type: "off", startDate, endDate }],
    });
  assert.equal(
    computeEligibilityFacts(leave("2026-11-25", "2026-11-25"), ann, target)
      .onLeave,
    true,
  );
  assert.equal(
    computeEligibilityFacts(leave("2026-11-20", "2026-11-26"), ann, target)
      .onLeave,
    true,
  );
  assert.equal(
    computeEligibilityFacts(leave("2026-11-26", "2026-11-27"), ann, target)
      .onLeave,
    false,
  );
});

test("someone else's leave does not count", () => {
  const s = schedule({
    leave: [
      {
        id: 1,
        staffId: 2,
        type: "off",
        startDate: "2026-11-25",
        endDate: "2026-11-25",
      },
    ],
  });
  assert.equal(computeEligibilityFacts(s, ann, target).onLeave, false);
});

test("a station with no row is unknown, an excluded row is excluded", () => {
  assert.equal(
    computeEligibilityFacts(schedule(), bo, target).stationStatus,
    "unknown",
  );
  const s = schedule({
    staffStations: [{ staffId: 2, stationCode: "ct", status: "excluded" }],
  });
  assert.equal(
    computeEligibilityFacts(s, bo, target).stationStatus,
    "excluded",
  );
});

test("already booked means a true time overlap", () => {
  // The previous night shift runs 19:00 to 07:00 and ends as the day shift starts.
  const touching = schedule({ shifts: [booked(1, 2, "2026-11-24")] });
  assert.equal(
    computeEligibilityFacts(touching, ann, target).alreadyBooked,
    false,
  );
  assert.equal(computeEligibilityFacts(touching, ann, target).restHours, 0);

  const overlapping = schedule({ shifts: [booked(1, 1, "2026-11-25")] });
  assert.equal(
    computeEligibilityFacts(overlapping, ann, target).alreadyBooked,
    true,
  );
});

test("rest is the smaller of the gap before and the gap after", () => {
  // Day shift 07:00-15:00 on the 25th; a day shift on the 24th ends 15:00 (16h before),
  // a night shift on the 25th starts 19:00 (4h after).
  const s = schedule({
    shifts: [booked(1, 1, "2026-11-24"), booked(1, 2, "2026-11-25")],
  });
  assert.equal(computeEligibilityFacts(s, ann, target).restHours, 4);
});

test("shifts just outside the period still count for rest", () => {
  const first = { shiftId: 2 };
  const s = schedule({ borderShifts: [booked(1, 2, "2026-11-20")] });
  assert.equal(computeEligibilityFacts(s, ann, first).restHours, 0);
});

test("week hours add this shift to the Saturday-to-Friday week, breaks included", () => {
  const s = schedule({
    shifts: [
      booked(1, 2, "2026-11-23"), // 12h, same week
      booked(1, 1, "2026-11-20"), // Friday before: previous week
      booked(1, 1, "2026-11-28"), // next Saturday: next week
      booked(2, 2, "2026-11-24"), // someone else
    ],
  });
  assert.equal(computeOvertimeFacts(s, ann, target).weekHours, 20);
});

test("period shifts count the shifts in the period plus this one", () => {
  const s = schedule({
    shifts: [
      booked(2, 1, "2026-11-21"),
      booked(2, 1, "2026-12-04"),
      booked(1, 1, "2026-11-22"),
    ],
    borderShifts: [booked(2, 1, "2026-12-05")],
  });
  assert.equal(computeOvertimeFacts(s, bo, target).periodShifts, 3);
});

test("an unknown shift is an error", () => {
  assert.throws(() =>
    computeEligibilityFacts(schedule(), ann, { shiftId: 99 }),
  );
  assert.throws(() => computeOvertimeFacts(schedule(), ann, { shiftId: 99 }));
});

test("each step computes exactly its own facts", () => {
  assert.deepEqual(
    Object.keys(computeEligibilityFacts(schedule(), ann, target)).sort(),
    [...ELIGIBILITY_FACTS].sort(),
  );
  assert.deepEqual(
    Object.keys(computeOvertimeFacts(schedule(), ann, target)).sort(),
    [...OVERTIME_FACTS].sort(),
  );
});

test("a candidate who holds the shift now is not blocked by it", () => {
  const s = schedule({
    shifts: [{ id: 50, staffId: 1, shiftTypeId: 1, startDate: "2026-11-25" }],
  });
  assert.equal(
    computeEligibilityFacts(s, ann, { shiftId: 50 }).alreadyBooked,
    false,
  );
});

test("a new shift with no row gives the same facts as the equivalent existing one", () => {
  const s = schedule({
    shifts: [booked(1, 2, "2026-11-24"), booked(1, 1, "2026-11-23")],
  });
  const slot = { shiftTypeId: 1, startDate: "2026-11-25" };
  assert.deepEqual(
    computeEligibilityFacts(s, ann, slot),
    computeEligibilityFacts(s, ann, target),
  );
  assert.deepEqual(
    computeOvertimeFacts(s, ann, slot),
    computeOvertimeFacts(s, ann, target),
  );
});

test("a new shift is blocked by what the candidate already works", () => {
  const s = schedule({ shifts: [booked(1, 1, "2026-11-25")] });
  assert.equal(
    computeEligibilityFacts(s, ann, { shiftTypeId: 1, startDate: "2026-11-25" })
      .alreadyBooked,
    true,
  );
});

test("an unknown shift type in a new shift is an error", () => {
  assert.throws(() =>
    computeEligibilityFacts(schedule(), ann, {
      shiftTypeId: 99,
      startDate: "2026-11-25",
    }),
  );
});

test("an overlapping shift is a booking clash, not also a rest problem", () => {
  const s = schedule({ shifts: [booked(1, 1, "2026-11-25")] });
  const facts = computeEligibilityFacts(s, ann, target);
  assert.equal(facts.alreadyBooked, true);
  assert.equal(facts.restHours, Infinity);
});

test("shifts on days the candidate is away are not counted as booked, rest or hours", () => {
  // Ann works the night shift on the 24th (to 07:00 on the 25th) but is away
  // on the 24th, so she is free for the 07:00 shift on the 25th.
  const s = schedule({
    shifts: [{ id: 9, staffId: 1, shiftTypeId: 2, startDate: "2026-11-24" }],
    leave: [
      {
        id: 1,
        staffId: 1,
        type: "off",
        startDate: "2026-11-24",
        endDate: "2026-11-24",
      },
    ],
  });
  const eligibility = computeEligibilityFacts(s, ann, { shiftId: 1 });
  assert.equal(eligibility.alreadyBooked, false);
  assert.equal(eligibility.restHours, Infinity);
  assert.equal(computeOvertimeFacts(s, ann, { shiftId: 1 }).weekHours, 8);
});
