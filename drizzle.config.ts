import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config();

const migrationDatabaseUrl =
  process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL || "";

export default defineConfig({
  casing: "snake_case",
  dbCredentials: {
    url: migrationDatabaseUrl,
  },
  dialect: "postgresql",
  out: "./migrations",
  schema: "./src/server/db/schema.ts",
  strict: true,
  verbose: true,
});
