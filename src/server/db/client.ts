import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

declare global {
  var dbPool: Pool | undefined;
  var db: NodePgDatabase | undefined;
}

function normalizePostgresUrlForNode(url: string) {
  const parsed = new URL(url);

  if (parsed.searchParams.get("sslrootcert") === "system") {
    parsed.searchParams.delete("sslrootcert");
  }

  return parsed.toString();
}

function createPool() {
  const rawConnectionString =
    process.env.DATABASE_URL ?? process.env.DATABASE_URL2;

  if (!rawConnectionString) {
    throw new Error(
      "DATABASE_URL or DATABASE_URL2 is required to initialize the database.",
    );
  }

  const connectionString = normalizePostgresUrlForNode(rawConnectionString);
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL or DATABASE_URL2 is required to initialize the database.",
    );
  }

  const requiresSsl =
    connectionString.includes("sslmode=require") ||
    connectionString.includes("sslmode=verify-full");

  return new Pool({
    connectionString,
    ssl: requiresSsl ? true : undefined,
  });
}

export function getDbPool() {
  const pool = globalThis.dbPool ?? createPool();

  if (process.env.NODE_ENV !== "production") {
    globalThis.dbPool = pool;
  }

  return pool;
}

export function getDb() {
  const db = globalThis.db ?? drizzle(getDbPool());

  if (process.env.NODE_ENV !== "production") {
    globalThis.db = db;
  }

  return db;
}
