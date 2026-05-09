import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config();

function normalizePostgresUrlForNode(url: string) {
  if (!url) {
    return url;
  }

  const parsed = new URL(url);

  if (parsed.searchParams.get("sslrootcert") === "system") {
    parsed.searchParams.delete("sslrootcert");
  }

  return parsed.toString();
}

const migrationDatabaseUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.DATABASE_URL2 ||
  process.env.DATABASE_URL ||
  "";

export default defineConfig({
  casing: "snake_case",
  dbCredentials: {
    url: normalizePostgresUrlForNode(migrationDatabaseUrl),
  },
  dialect: "postgresql",
  out: "./migrations",
  schema: "./src/server/db/schema.ts",
  strict: true,
  verbose: true,
});
