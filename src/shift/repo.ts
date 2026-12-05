import "server-only";
import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { shift } from "@/lib/db/schema";

type NewShift = typeof shift.$inferInsert;

export type ShiftRepo = ReturnType<typeof createShiftRepo>;

export function createShiftRepo(db: ReturnType<typeof getDb>) {
  return {
    async insert(row: NewShift) {
      const [created] = await db.insert(shift).values(row).returning();
      return created;
    },
    async remove(id: number) {
      const [removed] = await db
        .delete(shift)
        .where(eq(shift.id, id))
        .returning();
      return removed;
    },
  };
}
