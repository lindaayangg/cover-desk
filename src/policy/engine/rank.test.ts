import assert from "node:assert/strict";
import { test } from "node:test";
import { compareFacts, type Criterion } from "./rank";

type Person = { hours: number; type: "full" | "casual" };

const order: Criterion<Person>[] = [
  { lowest: "hours", step: 8 },
  { prefer: "type", order: ["full", "casual"] },
];

const compare = (a: Person, b: Person) => compareFacts(order, a, b);

test("hours in the same step are a tie, so the next line decides", () => {
  assert.equal(
    compare({ hours: 16, type: "full" }, { hours: 12, type: "casual" }),
    -1,
  );
});

test("an earlier line cannot be outweighed by a later one", () => {
  assert.equal(
    compare({ hours: 40, type: "full" }, { hours: 16, type: "casual" }),
    1,
  );
});

test("no difference on any line is a tie", () => {
  assert.equal(
    compare({ hours: 8, type: "full" }, { hours: 8, type: "full" }),
    0,
  );
});
