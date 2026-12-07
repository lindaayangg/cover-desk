import assert from "node:assert/strict";
import { test } from "node:test";
import { hoursBetween, overlaps, computeShiftInterval } from "./interval";

const HOUR = 3_600_000;
const at = (hour: number) => Date.parse("2026-11-25T00:00:00Z") + hour * HOUR;
const span = (from: number, to: number) => ({ start: at(from), end: at(to) });

test("a shift that runs past midnight ends the next day", () => {
  const night = computeShiftInterval("2026-11-25", {
    startTime: "19:00:00",
    lengthMinutes: 720,
  });
  assert.deepEqual(night, span(19, 31));
});

test("intervals that share time overlap, in either order", () => {
  assert.equal(overlaps(span(7, 15), span(12, 20)), true);
  assert.equal(overlaps(span(12, 20), span(7, 15)), true);
  assert.equal(overlaps(span(7, 15), span(8, 9)), true);
});

test("intervals that only touch or are apart do not overlap", () => {
  assert.equal(overlaps(span(7, 15), span(15, 20)), false);
  assert.equal(overlaps(span(7, 15), span(16, 20)), false);
});

test("hours between is the clear time, whichever comes first", () => {
  assert.equal(hoursBetween(span(7, 15), span(19, 31)), 4);
  assert.equal(hoursBetween(span(19, 31), span(7, 15)), 4);
  assert.equal(hoursBetween(span(7, 15), span(15, 20)), 0);
});
