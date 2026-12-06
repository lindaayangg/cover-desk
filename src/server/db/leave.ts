import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { leave } from "@/server/db/schema";

export async function insertLeave(row: typeof leave.$inferInsert) {
  const [created] = await getDb().insert(leave).values(row).returning();
  return created;
}

export async function deleteLeave(id: number) {
  const [removed] = await getDb()
    .delete(leave)
    .where(eq(leave.id, id))
    .returning();
  return removed;
}
