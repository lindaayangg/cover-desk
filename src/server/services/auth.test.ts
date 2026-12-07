import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { checkPassword, computeSessionToken, isSessionValid } from "./auth";

beforeEach(() => {
  process.env.APP_PASSWORD = "fake-password";
});

test("only the configured password is accepted", () => {
  assert.equal(checkPassword("fake-password"), true);
  assert.equal(checkPassword("wrong"), false);
  assert.equal(checkPassword(null), false);
});

test("a session ends when the password changes", () => {
  const token = computeSessionToken("fake-password");
  assert.equal(isSessionValid(token), true);
  process.env.APP_PASSWORD = "new-fake-password";
  assert.equal(isSessionValid(token), false);
});

test("nobody gets in when no password is configured", () => {
  delete process.env.APP_PASSWORD;
  assert.equal(checkPassword(""), false);
  assert.equal(isSessionValid(computeSessionToken("")), false);
});
