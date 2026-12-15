import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  neonPool: Pool | undefined;
};

/**
 * Neon Serverless WebSocket Pool driver (NOT neon-http).
 * Interactive ACID db.transaction() is required for atomic wallet balances,
 * split bills, transfers, and receivable settlements.
 */
export const pool =
  globalForDb.neonPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.neonPool = pool;
}

export const db = drizzle(pool, { schema });

export type DbClient = typeof db;
export type DbTransaction = Parameters<Parameters<DbClient["transaction"]>[0]>[0];
export type DbExecutor = DbClient | DbTransaction;
