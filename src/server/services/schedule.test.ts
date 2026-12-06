import assert from "node:assert/strict";
import { test } from "node:test";
import { getSchedule, InvalidScheduleError } from "./schedule";

test("an invalid date is rejected before the database", async () => {
  await assert.rejects(getSchedule("nope"), InvalidScheduleError);
});

test("dates whose period would leave the supported years are rejected before the database", async () => {
  for (const date of ["0001-01-01", "9999-12-31"]) {
    await assert.rejects(getSchedule(date), InvalidScheduleError);
  }
});
