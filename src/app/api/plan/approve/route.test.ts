import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "./route";

const post = (body: string) =>
  POST(new Request("http://x", { method: "POST", body }));

test("a body that is not JSON is rejected before the database", async () => {
  assert.equal((await post("nope")).status, 400);
});

test("a body that is not an object is rejected before the database", async () => {
  assert.equal((await post("[]")).status, 400);
});

test("a missing or malformed plan is rejected before the database", async () => {
  assert.equal(
    (await post(JSON.stringify({ date: "2026-12-05" }))).status,
    400,
  );
  const res = await post(
    JSON.stringify({ date: "2026-12-05", plan: [{ kind: "teleport" }] }),
  );
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), {
    errors: ["plan[0]: kind is not a known operation"],
  });
});

test("a bad date is rejected before the database", async () => {
  const res = await post(
    JSON.stringify({
      date: "soon",
      plan: [{ kind: "delete_shift", shiftId: 1 }],
    }),
  );
  assert.equal(res.status, 400);
});
