import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";

// The schema says Measurement, as the glossary does: a database migrated from scratch keeps no
// name from when the concept was called a measure.
const ctx = await createTestContext({ modules: [biometricsServer] });

describe("the biometrics schema's names", () => {
  test("say measurement, never measure alone", async () => {
    const names = await ctx.db.execute<{ kind: string; name: string }>(sql`
      SELECT 'table' AS kind, c.relname AS name FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'mod_biometrics' AND c.relkind IN ('r', 'p', 'i', 'S', 'v')
      UNION ALL
      SELECT 'column', table_name || '.' || column_name FROM information_schema.columns
        WHERE table_schema = 'mod_biometrics'
      UNION ALL
      SELECT 'constraint', con.conname FROM pg_constraint con
        JOIN pg_namespace n ON n.oid = con.connamespace WHERE n.nspname = 'mod_biometrics'
    `);

    const stale = names.rows.filter(({ name }) => /measure(?!ment)/.test(name));
    expect(stale).toEqual([]);
    expect(names.rows).toContainEqual({ kind: "table", name: "measurement_definition_history" });
  });
});
