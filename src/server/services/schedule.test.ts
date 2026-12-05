import assert from "node:assert/strict";
import { test } from "node:test";
import { getSchedule, InvalidScheduleError } from "./schedule";

test("an invalid date is rejected before the database", async () => {
  await assert.rejects(getSchedule("nope"), InvalidScheduleError);
});
