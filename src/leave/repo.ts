import "server-only";
import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { leave } from "@/lib/db/schema";

type NewLeave = typeof leave.$inferInsert;

export type LeaveRepo = ReturnType<typeof createLeaveRepo>;

export function createLeaveRepo(db: ReturnType<typeof getDb>) {
  return {
    async insert(row: NewLeave) {
      const [created] = await db.insert(leave).values(row).returning();
      return created;
    },
    async remove(id: number) {
      const [removed] = await db
        .delete(leave)
        .where(eq(leave.id, id))
        .returning();
      return removed;
    },
  };
}
