import "server-only";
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
  };
}
