import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assignShift,
  InvalidShiftError,
  removeShift,
  ShiftNotFoundError,
} from "./service";

const valid = { staffId: 3, shiftTypeId: 7, startDate: "2026-03-02" };

test("assigns a valid shift through the repo", async () => {
  const saved: unknown[] = [];
  const repo = {
    insert: async (row: object) => {
      saved.push(row);
      return { id: 1, ...row } as never;
    },
  };
  await assignShift(repo, valid);
  assert.deepEqual(saved, [valid]);
});

test("an invalid shift never reaches the repo", async () => {
  let called = false;
  const repo = {
    insert: async () => {
      called = true;
      return undefined as never;
    },
  };
  await assert.rejects(
    assignShift(repo, { ...valid, startDate: "nope" }),
    InvalidShiftError,
  );
  assert.equal(called, false);
});

test("removes an existing shift", async () => {
  const repo = { remove: async (id: number) => ({ id }) as never };
  assert.deepEqual(await removeShift(repo, 5), { id: 5 });
});

test("removing a missing shift is a not-found error", async () => {
  const repo = { remove: async () => undefined as never };
  await assert.rejects(removeShift(repo, 99), ShiftNotFoundError);
});

test("a bad id never reaches the repo", async () => {
  let called = false;
  const repo = {
    remove: async () => {
      called = true;
      return undefined as never;
    },
  };
  await assert.rejects(removeShift(repo, "abc"), InvalidShiftError);
  assert.equal(called, false);
});
