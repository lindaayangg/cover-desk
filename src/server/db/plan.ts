import "server-only";
import { eq } from "drizzle-orm";
import type { Operation } from "@/domain/plan";
import { getDb } from "@/server/db";
import { leave, planLog, shift } from "@/server/db/schema";

type Db = ReturnType<typeof getDb>;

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

// The log row and every operation succeed together or not at all.
export async function persistPlan(plan: Operation[]) {
  const db = getDb();
  await db.batch([
    db.insert(planLog).values({ operations: plan }),
    ...planStatements(db, plan),
  ]);
}
