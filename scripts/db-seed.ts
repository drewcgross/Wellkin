// `pnpm db:seed [--persona <key>]… [--anchor <ISO instant>]`: seeds the dev personas into
// DATABASE_URL, skipping users that exist. Dev only: refuses unless WELLKIN_AUTH=dev.
import { parseSeedArgs, seedPersonas } from "@wellkin/dev-seed";
import { AuthMode, authModeFrom, connectDatabase, systemClock } from "@wellkin/core/server";

// authModeFrom throws for production or a missing WELLKIN_AUTH; the check keeps that true
// once real auth modes exist.
if (authModeFrom(process.env) !== AuthMode.Dev) {
  throw new Error("db:seed runs only under WELLKIN_AUTH=dev");
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const options = parseSeedArgs(process.argv.slice(2), systemClock.now());
const { db, close } = connectDatabase(databaseUrl);
try {
  const { created, skipped } = await seedPersonas(db, options);
  process.stdout.write(
    `Seeded: ${created.join(", ") || "none"}. Skipped (exist): ${skipped.join(", ") || "none"}.\n`,
  );
} finally {
  await close();
}
