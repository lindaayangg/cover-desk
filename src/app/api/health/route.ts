import { sql } from "drizzle-orm";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (err) {
    // Log details server-side only; don't leak connection info to callers.
    console.error("health check failed", err);
    return Response.json({ ok: false }, { status: 503 });
  }
}
