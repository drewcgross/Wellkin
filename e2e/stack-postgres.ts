// The stack's database part: one Postgres container whose template database is migrated and
// seeded once, and working databases copied from it, as the integration tests' template is.
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { connectDatabase, migrateCore, migrateModules } from "@wellkin/core/server";
import { composePostgresImage } from "@wellkin/core/testing";
import { seedPersonas } from "@wellkin/dev-seed";
import { serverModules } from "../apps/server/modules.ts";

const TEMPLATE_DATABASE = "wellkin_e2e_template";
const DATABASE_NAME = /^[a-z_][a-z0-9_]*$/;

export interface SeededPostgres {
  /** Connection URL of the container's maintenance database, from which databases are copied. */
  adminUrl: string;
  stop: () => Promise<void>;
}

/** Starts Postgres with a template database migrated and seeded with every persona at `anchor`. */
export async function startSeededPostgres(anchor: Date): Promise<SeededPostgres> {
  // A throwaway database needs no crash safety; skipping disk syncs makes seeding faster.
  const container = await new PostgreSqlContainer(await composePostgresImage())
    .withDatabase(TEMPLATE_DATABASE)
    .withCommand([
      "postgres",
      "-c",
      "fsync=off",
      "-c",
      "synchronous_commit=off",
      "-c",
      "full_page_writes=off",
    ])
    .start();
  try {
    const { db, close } = connectDatabase(container.getConnectionUri());
    try {
      await migrateCore(db);
      await migrateModules(db, serverModules);
      await seedPersonas(db, { anchor });
    } finally {
      // CREATE DATABASE … TEMPLATE fails while any session is connected to the template.
      await close();
    }
  } catch (error) {
    await container.stop();
    throw error;
  }
  const admin = new URL(container.getConnectionUri());
  admin.pathname = "/postgres";
  return {
    adminUrl: admin.toString(),
    stop: async () => {
      await container.stop();
    },
  };
}

/**
 * Copies the seeded template into a new database `name` (lowercase letters, digits and
 * underscores) and resolves to its connection URL. Fails if `name` already exists.
 */
export async function createDatabaseFromTemplate(adminUrl: string, name: string): Promise<string> {
  if (!DATABASE_NAME.test(name)) throw new Error(`Not a plain database name: ${name}`);
  const { db, close } = connectDatabase(adminUrl);
  try {
    await db.execute(`CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DATABASE}`);
  } finally {
    await close();
  }
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  return url.toString();
}
