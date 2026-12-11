import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import type { ServerModule } from "./server-module.ts";

// A minimal wellness module for core's own tests of the module contract.
const inspect = defineCapability({
  id: "modules.fixture.inspect",
  kind: "query",
  description: "Report the schema the handler's queries resolve in and the synced markers.",
  input: z.strictObject({}),
  output: z.object({ schema: z.string(), markers: z.number() }),
  async handler(ctx) {
    // Unqualified on purpose: resolves only through the module's scoped search_path.
    const { rows } = await ctx.db.execute<{ schema: string; markers: number }>(
      sql`SELECT current_schema() AS schema, (SELECT count(*)::int FROM marker) AS markers`,
    );
    const [row] = rows;
    if (!row) throw new Error("no row");
    return row;
  },
});

export const fixtureModule: ServerModule = {
  id: "fixture",
  name: "modules.fixture.name",
  schema: "mod_fixture",
  migrations: fileURLToPath(new URL("./fixture-migrations", import.meta.url)),
  async afterMigrate(db) {
    await db.execute(sql`INSERT INTO mod_fixture.marker VALUES ('synced') ON CONFLICT DO NOTHING`);
  },
  capabilities: [inspect],
  messages: { "modules.fixture.name": "Fixture" },
};
