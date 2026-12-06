import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "./route";
import { DELETE } from "./[id]/route";

test("a body that is not JSON is rejected before the database", async () => {
  const res = await POST(
    new Request("http://x", { method: "POST", body: "nope" }),
  );
  assert.equal(res.status, 400);
});

test("an invalid body is rejected before the database", async () => {
  const res = await POST(
    new Request("http://x", { method: "POST", body: JSON.stringify({}) }),
  );
  assert.equal(res.status, 400);
});

test("a bad id is rejected before the database", async () => {
  const res = await DELETE(new Request("http://x", { method: "DELETE" }), {
    params: Promise.resolve({ id: "abc" }),
  });
  assert.equal(res.status, 400);
});
