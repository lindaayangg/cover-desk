import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createLeave,
  InvalidLeaveError,
  LeaveNotFoundError,
  removeLeave,
} from "./service";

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
  await createLeave(repo, valid);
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
    createLeave(repo, { ...valid, endDate: "2026-03-01" }),
    InvalidLeaveError,
  );
  assert.equal(called, false);
});

test("removes existing leave", async () => {
  const repo = { remove: async (id: number) => ({ id }) as never };
  assert.deepEqual(await removeLeave(repo, 5), { id: 5 });
});

test("removing missing leave is a not-found error", async () => {
  const repo = { remove: async () => undefined as never };
  await assert.rejects(removeLeave(repo, 99), LeaveNotFoundError);
});

test("a bad id never reaches the repo", async () => {
  let called = false;
  const repo = {
    remove: async () => {
      called = true;
      return undefined as never;
    },
  };
  await assert.rejects(removeLeave(repo, "abc"), InvalidLeaveError);
  assert.equal(called, false);
});
