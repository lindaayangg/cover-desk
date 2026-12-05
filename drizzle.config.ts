import { defineConfig } from "drizzle-kit";

// Migrations use the unpooled connection. Load env first, e.g.:
//   npx dotenv -e .env.local -- npx drizzle-kit push
export default defineConfig({
  dialect: "postgresql",
  casing: "snake_case",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },
});
