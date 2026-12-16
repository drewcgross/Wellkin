// `pnpm admin:grant <user id> --by <operator>`: makes a user an administrator in DATABASE_URL
// (ADR 0008), recording the time and the operator as the granting principal. A user already
// granted keeps their first grant. Backend configuration is the only way to grant outside the
// dev seed.
import { parseArgs } from "node:util";
import {
  connectDatabase,
  grantAdministrator,
  PrincipalKind,
  systemClock,
} from "@wellkin/core/server";

const { positionals, values } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: { by: { type: "string" } },
});
const [userId] = positionals;
if (positionals.length !== 1 || userId === undefined || !values.by) {
  throw new Error("Usage: pnpm admin:grant <user id> --by <operator>");
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const { db, close } = connectDatabase(databaseUrl);
try {
  const granted = await grantAdministrator(
    db,
    { clock: systemClock },
    {
      userId,
      grantedBy: { kind: PrincipalKind.System, id: values.by },
    },
  );
  process.stdout.write(
    granted ? `${userId} is now an administrator.\n` : `${userId} was already an administrator.\n`,
  );
} finally {
  await close();
}
