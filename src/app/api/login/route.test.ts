import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { POST } from "./route";

beforeEach(() => {
  process.env.APP_PASSWORD = "fake-password";
});

const post = (password: string) =>
  POST(
    new Request("http://x", {
      method: "POST",
      body: new URLSearchParams({ password }),
    }),
  );

test("the right password starts a browser-session cookie", async () => {
  const res = await post("fake-password");
  assert.equal(res.headers.get("location"), "/");
  const cookie = res.headers.get("set-cookie") ?? "";
  assert.match(cookie, /^cover_desk_session=.+HttpOnly/);
  assert.doesNotMatch(cookie, /fake-password|max-age|expires/i);
});

test("a wrong password sets no cookie", async () => {
  const res = await post("wrong");
  assert.equal(res.headers.get("location"), "/login?error=1");
  assert.equal(res.headers.get("set-cookie"), null);
});
