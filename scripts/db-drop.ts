// `pnpm db:drop`, the first step of `pnpm db:reset`: drops every Wellkin schema (core, module
// schemas and the migration ledgers) in DATABASE_URL. Dev only: refuses unless WELLKIN_AUTH=dev.
import { AuthMode, authModeFrom, connectDatabase } from "@wellkin/core/server";

if (authModeFrom(process.env) !== AuthMode.Dev) {
  throw new Error("db:drop runs only under WELLKIN_AUTH=dev");
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const { db, close } = connectDatabase(databaseUrl);
try {
  // Every schema but Postgres's own and `public`, so new module schemas need no change here.
  const { rows } = await db.execute<{ name: string }>(`
    SELECT schema_name AS name FROM information_schema.schemata
    WHERE schema_name NOT IN ('public', 'information_schema') AND schema_name NOT LIKE 'pg\\_%'
  `);
  if (rows.length > 0) {
    const names = rows.map(({ name }) => `"${name.replaceAll('"', '""')}"`).join(", ");
    await db.execute(`DROP SCHEMA ${names} CASCADE`);
  }
  process.stdout.write(`Dropped: ${rows.map(({ name }) => name).join(", ") || "nothing"}.\n`);
} finally {
  await close();
}
