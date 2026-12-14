import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Database } from "../db/database.ts";
import { assertServerModules, type ServerModule } from "./server-module.ts";

/**
 * Applies each module's migrations, then its `afterMigrate` hook, in registry order. Run after
 * `migrateCore`. Idempotent: each module has its own ledger, `drizzle.mod_<id>_migrations`, so
 * taking a module out of the registry leaves its schema, data and ledger untouched (ADR 0002).
 */
export async function migrateModules(
  db: Database,
  modules: readonly ServerModule[],
): Promise<void> {
  assertServerModules(modules);
  for (const module of modules) {
    await migrate(db, {
      migrationsFolder: module.migrations,
      migrationsSchema: "drizzle",
      migrationsTable: `${module.schema}_migrations`,
    });
    await module.afterMigrate?.(db);
  }
}
