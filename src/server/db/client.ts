import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

declare global {
  var dbPool: Pool | undefined;
  var db: NodePgDatabase | undefined;
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required to initialize the database.");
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
