import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { shift } from "@/server/db/schema";

export async function insertShift(row: typeof shift.$inferInsert) {
  const [created] = await getDb().insert(shift).values(row).returning();
  return created;
}

export async function deleteShift(id: number) {
  const [removed] = await getDb()
    .delete(shift)
    .where(eq(shift.id, id))
    .returning();
  return removed;
}
