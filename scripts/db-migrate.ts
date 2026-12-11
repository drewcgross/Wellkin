// `pnpm db:migrate`: applies migrations to DATABASE_URL. Core migrates first, then modules in
// registry order once they exist (issue #21). Safe to re-run.
import { connectDatabase, migrateCore } from "@wellkin/core/server";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const { db, close } = connectDatabase(databaseUrl);
try {
  await migrateCore(db);
  process.stdout.write("Migrations applied.\n");
} finally {
  await close();
}
