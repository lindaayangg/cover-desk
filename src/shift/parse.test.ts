import assert from "node:assert/strict";
import { test } from "node:test";
import { parseShift } from "./parse";

const valid = { staffId: 3, shiftTypeId: 7, startDate: "2026-03-02" };

test("accepts a valid shift", () => {
  assert.deepEqual(parseShift(valid), { ok: true, value: valid });
});

test("rejects bad ids", () => {
  assert.equal(parseShift({ ...valid, staffId: 0 }).ok, false);
  assert.equal(parseShift({ ...valid, shiftTypeId: "7" }).ok, false);
});

test("rejects impossible and malformed dates", () => {
  assert.equal(parseShift({ ...valid, startDate: "2026-02-30" }).ok, false);
  assert.equal(parseShift({ ...valid, startDate: "2026-13-01" }).ok, false);
  assert.equal(parseShift({ ...valid, startDate: undefined }).ok, false);
});

test("reports every problem at once", () => {
  const r = parseShift({});
  assert.equal(r.ok === false && r.errors.length, 3);
});
