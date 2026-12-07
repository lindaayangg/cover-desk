import "server-only";
import { eq, sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import type { Operation } from "@/domain/plan/plan";
import { runTransaction } from "@/server/db";
import { fingerprintSql } from "@/server/db/schedule";
import type * as schema from "@/server/db/schema";
import { leave, planLog, shift } from "@/server/db/schema";

// Any Postgres client or transaction: the statements are only built here.
type Db = PgDatabase<any, typeof schema>;

// One statement per operation, in plan order.
export function planStatements(db: Db, plan: Operation[]) {
  return plan.map((operation) => {
    switch (operation.kind) {
      case "add_leave":
        return db.insert(leave).values({
          staffId: operation.staffId,
          type: operation.type,
          startDate: operation.startDate,
          endDate: operation.endDate,
        });
      case "remove_leave":
        return db.delete(leave).where(eq(leave.id, operation.leaveId));
      case "unassign_shift":
        return db
          .update(shift)
          .set({ staffId: null })
          .where(eq(shift.id, operation.shiftId));
      case "delete_shift":
        return db.delete(shift).where(eq(shift.id, operation.shiftId));
      case "assign_shift": {
        const { staffId, target } = operation;
        return "shiftId" in target
          ? db
              .update(shift)
              .set({ staffId })
              .where(eq(shift.id, target.shiftId))
          : db.insert(shift).values({ staffId, ...target });
      }
    }
  });
}

export class ScheduleChangedError extends Error {
  constructor() {
    super("The schedule changed while you were approving");
  }
}

type Snapshot = { start: string; end: string; fingerprint: string };

// One transaction: take a lock so approvals queue up, refuse if the period no
// longer matches what the plan was checked against, then write the log row and
// every operation. Any failure rolls all of it back.
export async function persistPlan(plan: Operation[], snapshot: Snapshot) {
  await runTransaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(7001)`);
    const { rows } = await tx.execute<{ digest: string }>(
      fingerprintSql(snapshot.start, snapshot.end),
    );
    if (rows[0].digest !== snapshot.fingerprint) {
      throw new ScheduleChangedError();
    }
    await tx.insert(planLog).values({ operations: plan });
    for (const statement of planStatements(tx, plan)) await statement;
  });
}
