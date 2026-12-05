import assert from "node:assert/strict";
import { test } from "node:test";
import { isId } from "./ids";

test("accepts positive whole numbers", () => {
  assert.equal(isId(1), true);
  assert.equal(isId(42), true);
});

test("rejects zero, negatives, fractions and non-numbers", () => {
  assert.equal(isId(0), false);
  assert.equal(isId(-3), false);
  assert.equal(isId(1.5), false);
  assert.equal(isId("3"), false);
  assert.equal(isId(undefined), false);
});
