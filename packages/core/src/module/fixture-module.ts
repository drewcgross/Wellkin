import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import {
  type ScaleMetricDeclaration,
  metricValuesInput,
  metricValuesOutput,
  userMetricsInput,
  userMetricsOutput,
} from "../metric/metric.ts";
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

const metricValues = defineCapability({
  id: "modules.fixture.metricValues",
  kind: "query",
  description: "Return the fixture metric's one value.",
  input: metricValuesInput,
  output: metricValuesOutput,
  handler: async () => [
    { takenAt: "2026-02-01T08:00:00.000Z", value: { value: 82.4, unit: "kg" } },
  ],
});

// Each user's own scale metrics, by measurement, standing in for custom measurements. In memory: users
// are unique per test, so tests never see each other's.
const scalesByUser = new Map<string, Map<string, ScaleMetricDeclaration>>();

const trackScale = defineCapability({
  id: "modules.fixture.trackScale",
  kind: "command",
  description: "Offer the user a scale metric of their own, or change its name and bounds.",
  input: z.strictObject({
    measurement: z.string(),
    name: z.string(),
    min: z.number().int(),
    max: z.number().int(),
  }),
  output: z.object({}),
  async handler(ctx, { measurement, name, min, max }) {
    const scales = scalesByUser.get(ctx.userId) ?? new Map<string, ScaleMetricDeclaration>();
    scales.set(measurement, {
      id: `modules.fixture.${measurement}`,
      name: { text: name },
      scale: { min, max },
      values: "modules.fixture.metricValues",
    });
    scalesByUser.set(ctx.userId, scales);
    return {};
  },
});

const userMetrics = defineCapability({
  id: "modules.fixture.userMetrics",
  kind: "query",
  description: "Return the user's own scale metrics.",
  input: userMetricsInput,
  output: userMetricsOutput,
  handler: async (ctx) => ({ items: [...(scalesByUser.get(ctx.userId)?.values() ?? [])] }),
});

// Stands in for a consumer module (Goals) reading another module's capability.
const probe = defineCapability({
  id: "modules.fixture.probe",
  kind: "query",
  description: "Invoke a capability through ctx.invoke and report its Result and the schema after.",
  input: z.strictObject({ capabilityId: z.string(), input: z.unknown() }),
  output: z.object({ result: z.unknown(), schema: z.string() }),
  async handler(ctx, { capabilityId, input }) {
    const result = await ctx.invoke(capabilityId, input);
    const { rows } = await ctx.db.execute<{ schema: string }>(
      sql`SELECT current_schema() AS schema`,
    );
    return { result, schema: rows[0]?.schema ?? "" };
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
  capabilities: [inspect, metricValues, probe, trackScale, userMetrics],
  userMetrics: "modules.fixture.userMetrics",
  metrics: [
    {
      id: "modules.fixture.weight",
      name: "modules.fixture.weight",
      dimension: "mass",
      canonicalUnit: "kg",
      precision: { kg: 0.1, lb: 0.1 },
      kind: "level",
      values: "modules.fixture.metricValues",
    },
  ],
  messages: { "modules.fixture.name": "Fixture", "modules.fixture.weight": "Fixture weight" },
};
