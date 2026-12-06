import { neon, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzleWs } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// Lazy init so `next build` doesn't crash when DATABASE_URL isn't set yet.
// Do not wrap this in a Proxy; use the plain function.
function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return drizzle(neon(url), { schema, casing: "snake_case" });
}

let _db: ReturnType<typeof createDb> | null = null;

export function getDb() {
  if (!_db) _db = createDb();
  return _db;
}

// The HTTP client above cannot hold a transaction open between statements, so
// work that must read and then write atomically gets its own connection.
export async function runTransaction<T>(
  work: (
    tx: Parameters<
      Parameters<ReturnType<typeof drizzleWs<typeof schema>>["transaction"]>[0]
    >[0],
  ) => Promise<T>,
) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url });
  try {
    return await drizzleWs(pool, { schema, casing: "snake_case" }).transaction(
      work,
    );
  } finally {
    await pool.end();
  }
}
