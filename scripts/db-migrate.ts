// `pnpm db:migrate`: applies migrations to DATABASE_URL. Core migrates first, then the server's
// registered wellness and system modules in registry order (issue #21). Safe to re-run.
import { connectDatabase, migrateCore, migrateModules } from "@wellkin/core/server";
import { serverModules } from "../apps/server/modules.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const { db, close } = connectDatabase(databaseUrl);
try {
  await migrateCore(db);
  await migrateModules(db, serverModules);
  process.stdout.write("Migrations applied.\n");
} finally {
  await close();
}
