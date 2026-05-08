import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

declare global {
  var dbPool: Pool | undefined;
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required to initialize the database.");
  }

  return new Pool({
    connectionString,
    ssl: connectionString.includes("sslmode=require")
      ? { rejectUnauthorized: false }
      : undefined,
  });
}

export const dbPool = globalThis.dbPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalThis.dbPool = dbPool;
}

export const db = drizzle(dbPool);
