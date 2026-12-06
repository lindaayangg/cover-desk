import assert from "node:assert/strict";
import { test } from "node:test";
import { planStatements } from "./plan";
import { getDb } from "@/server/db";

// The client only connects when a query runs, so building SQL needs no database.
process.env.DATABASE_URL = "postgres://user:pass@localhost/db";

const sqlOf = (...plan: Parameters<typeof planStatements>[1]) =>
  planStatements(getDb(), plan).map((q) => {
    const { sql, params } = q.toSQL();
    return [sql, params];
  });

test("each operation becomes one statement, in order", () => {
  assert.deepEqual(
    sqlOf(
      {
        kind: "add_leave",
        staffId: 2,
        type: "vacation",
        startDate: "2026-12-08",
        endDate: "2026-12-09",
      },
      { kind: "remove_leave", leaveId: 4 },
      { kind: "unassign_shift", shiftId: 5 },
      { kind: "delete_shift", shiftId: 6 },
    ),
    [
      [
        'insert into "leave" ("id", "staff_id", "type", "start_date", "end_date") values (default, $1, $2, $3, $4)',
        [2, "vacation", "2026-12-08", "2026-12-09"],
      ],
      ['delete from "leave" where "leave"."id" = $1', [4]],
      ['update "shift" set "staff_id" = $1 where "shift"."id" = $2', [null, 5]],
      ['delete from "shift" where "shift"."id" = $1', [6]],
    ],
  );
});

test("assigning updates an existing shift or inserts a new one", () => {
  assert.deepEqual(
    sqlOf(
      { kind: "assign_shift", staffId: 3, target: { shiftId: 5 } },
      {
        kind: "assign_shift",
        staffId: 3,
        target: { shiftTypeId: 1, startDate: "2026-12-08" },
      },
    ),
    [
      ['update "shift" set "staff_id" = $1 where "shift"."id" = $2', [3, 5]],
      [
        'insert into "shift" ("id", "shift_type_id", "staff_id", "start_date") values (default, $1, $2, $3)',
        [1, 3, "2026-12-08"],
      ],
    ],
  );
});
