import { fileURLToPath } from "node:url";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "./schema.ts";

export type Database = NodePgDatabase<typeof schema>;

/** An open transaction; capability handlers only ever see one. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Either a pooled handle or an open transaction, for store functions used by both. */
export type Queryable = Database | Transaction;

export interface DatabaseConnection {
  db: Database;
  close: () => Promise<void>;
}

/** Opens a pooled connection. `databaseUrl` is a secret: read it only on the server. */
export function connectDatabase(databaseUrl: string): DatabaseConnection {
  const pool = new Pool({ connectionString: databaseUrl });
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

/**
 * Applies core's migrations. Idempotent: applied migrations are tracked in
 * `drizzle.core_migrations`, one ledger per owner, so modules can keep their own beside it.
 * The ledger stays out of `core` because the first migration creates that schema.
 */
export async function migrateCore(db: Database): Promise<void> {
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../../migrations", import.meta.url)),
    migrationsSchema: "drizzle",
    migrationsTable: "core_migrations",
  });
}
