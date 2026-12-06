import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, datesBetween, isCalendarDate, isWeekend } from "./dates";

test("accepts real dates, including a leap day", () => {
  assert.equal(isCalendarDate("2026-03-02"), true);
  assert.equal(isCalendarDate("2028-02-29"), true);
});

test("rejects impossible dates", () => {
  assert.equal(isCalendarDate("2026-02-30"), false);
  assert.equal(isCalendarDate("2026-02-29"), false);
  assert.equal(isCalendarDate("2026-13-01"), false);
});

test("rejects wrong formats and non-strings", () => {
  assert.equal(isCalendarDate("03/06/2026"), false);
  assert.equal(isCalendarDate("2026-3-2"), false);
  assert.equal(isCalendarDate(undefined), false);
  assert.equal(isCalendarDate(20260302), false);
});

test("addDays moves across month ends and backwards", () => {
  assert.equal(addDays("2026-11-30", 1), "2026-12-01");
  assert.equal(addDays("2026-12-01", -1), "2026-11-30");
});

test("datesBetween lists every day, both ends included", () => {
  assert.deepEqual(datesBetween("2026-11-29", "2026-12-02"), [
    "2026-11-29",
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
  ]);
  assert.deepEqual(datesBetween("2026-12-01", "2026-12-01"), ["2026-12-01"]);
});

test("isWeekend is Saturday and Sunday only", () => {
  assert.equal(isWeekend("2026-12-04"), false);
  assert.equal(isWeekend("2026-12-05"), true);
  assert.equal(isWeekend("2026-12-06"), true);
  assert.equal(isWeekend("2026-12-07"), false);
});
