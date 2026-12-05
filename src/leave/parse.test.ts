import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLeave } from "./parse";

const valid = {
  staffId: 3,
  type: "vacation",
  startDate: "2026-03-02",
  endDate: "2026-03-06",
};

test("accepts a valid range", () => {
  assert.deepEqual(parseLeave(valid), { ok: true, value: valid });
});

test("a single day is valid (end equals start)", () => {
  assert.equal(parseLeave({ ...valid, endDate: valid.startDate }).ok, true);
});

test("rejects an end before the start", () => {
  const r = parseLeave({ ...valid, endDate: "2026-03-01" });
  assert.deepEqual(r, {
    ok: false,
    errors: ["endDate must not be before startDate"],
  });
});

test("rejects an unknown leave type", () => {
  const r = parseLeave({ ...valid, type: "holiday" });
  assert.equal(r.ok, false);
});

test("rejects impossible and malformed dates", () => {
  assert.equal(parseLeave({ ...valid, startDate: "2026-02-30" }).ok, false);
  assert.equal(parseLeave({ ...valid, endDate: "03/06/2026" }).ok, false);
  assert.equal(parseLeave({ ...valid, startDate: undefined }).ok, false);
});

test("rejects a bad staff id", () => {
  assert.equal(parseLeave({ ...valid, staffId: 0 }).ok, false);
  assert.equal(parseLeave({ ...valid, staffId: "3" }).ok, false);
});

test("reports every problem at once", () => {
  const r = parseLeave({});
  assert.equal(r.ok === false && r.errors.length, 4);
});
