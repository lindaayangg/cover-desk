import assert from "node:assert/strict";
import { test } from "node:test";
import { computePayPeriod, computeWeek } from "./schedule";

test("a period runs Saturday to the Friday 13 days later", () => {
  assert.deepEqual(computePayPeriod("2026-11-21"), {
    start: "2026-11-21",
    end: "2026-12-04",
  });
  assert.deepEqual(computePayPeriod("2026-12-04"), {
    start: "2026-11-21",
    end: "2026-12-04",
  });
});

test("the next day starts the next period", () => {
  assert.deepEqual(computePayPeriod("2026-12-05"), {
    start: "2026-12-05",
    end: "2026-12-18",
  });
});

test("dates before the anchor still land in a Saturday-start period", () => {
  assert.deepEqual(computePayPeriod("2026-11-20"), {
    start: "2026-11-07",
    end: "2026-11-20",
  });
});

test("a week runs Saturday to Friday and two weeks make a period", () => {
  assert.deepEqual(computeWeek("2026-11-21"), {
    start: "2026-11-21",
    end: "2026-11-27",
  });
  assert.deepEqual(computeWeek("2026-12-04"), {
    start: "2026-11-28",
    end: "2026-12-04",
  });
  assert.deepEqual(computeWeek("2026-11-20"), {
    start: "2026-11-14",
    end: "2026-11-20",
  });
});
