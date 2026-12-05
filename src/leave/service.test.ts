import assert from "node:assert/strict";
import { test } from "node:test";
import { InvalidLeaveError, markLeave } from "./service";

const valid = {
  staffId: 3,
  type: "vacation",
  startDate: "2026-03-02",
  endDate: "2026-03-06",
};

test("saves valid leave through the repo", async () => {
  const saved: unknown[] = [];
  const repo = {
    insert: async (row: object) => {
      saved.push(row);
      return { id: 1, ...row } as never;
    },
  };
  await markLeave(repo, valid);
  assert.deepEqual(saved, [valid]);
});

test("invalid leave never reaches the repo", async () => {
  let called = false;
  const repo = {
    insert: async () => {
      called = true;
      return undefined as never;
    },
  };
  await assert.rejects(
    markLeave(repo, { ...valid, endDate: "2026-03-01" }),
    InvalidLeaveError,
  );
  assert.equal(called, false);
});
