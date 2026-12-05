import assert from "node:assert/strict";
import { test } from "node:test";
import { isCalendarDate } from "./dates";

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
