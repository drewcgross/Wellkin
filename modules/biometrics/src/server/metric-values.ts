import {
  assertWithinMetricCap,
  defineCapability,
  METRIC_VALUES_CAP,
  type MetricDeclaration,
  MetricKind,
  metricValuesInput,
  metricValuesOutput,
} from "@wellkin/core/server";
import { and, asc, eq, gte, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { reading } from "./schema.ts";

const METRIC_VALUES = "modules.biometrics.metricValues";

/** Each measure is the metric `modules.biometrics.<measure>` (spec #21 "Metrics"). */
export const metricIdOf = (measure: string) => `modules.biometrics.${measure}`;

/** The metrics Biometrics offers: one `level` metric per configured measure. */
export function biometricsMetrics(measures: readonly ConfiguredMeasure[]): MetricDeclaration[] {
  return measures.map((measure) => ({
    id: metricIdOf(measure.id),
    name: measure.nameKey,
    dimension: measure.dimension,
    canonicalUnit: measure.canonicalUnit,
    precision: measure.precision,
    kind: MetricKind.Level,
    values: METRIC_VALUES,
  }));
}

/** `modules.biometrics.metricValues`: a measure's readings in core's metric shape. */
export function metricValues(measures: readonly ConfiguredMeasure[]) {
  const byMetricId = new Map(measures.map((measure) => [metricIdOf(measure.id), measure]));

  return defineCapability({
    id: METRIC_VALUES,
    kind: "query",
    description: `Return the user's readings of a Biometrics metric (one per measure, e.g. \`modules.biometrics.weight\`) taken from \`from\` (inclusive) to \`to\` (exclusive), oldest first, as raw points in the measure's canonical unit. Unpaged: a window holding more than ${METRIC_VALUES_CAP} points fails with \`rule_violation\` (\`too_many_points\`); narrow it. Deleted readings are excluded.`,
    input: metricValuesInput.extend({
      metricId: z
        .enum([...byMetricId.keys()])
        .meta({ description: "The metric id, e.g. `modules.biometrics.weight`." }),
    }),
    output: metricValuesOutput,
    async handler(ctx, { metricId, from, to }) {
      const measure = byMetricId.get(metricId);
      if (!measure) throw new Error(`Metric ${metricId} passed validation but is not configured`);
      const rows = await ctx.db
        .select({ takenAt: reading.takenAt, value: reading.value })
        .from(reading)
        .where(
          and(
            eq(reading.userId, ctx.userId),
            eq(reading.measureId, measure.id),
            isNull(reading.deletedAt),
            from === undefined ? undefined : gte(reading.takenAt, new Date(from)),
            to === undefined ? undefined : lt(reading.takenAt, new Date(to)),
          ),
        )
        .orderBy(asc(reading.takenAt), asc(reading.id))
        // One over the cap tells a full window from an overfull one.
        .limit(METRIC_VALUES_CAP + 1);
      assertWithinMetricCap(rows.length);
      return rows.map((row) => ({
        takenAt: row.takenAt.toISOString(),
        value: { value: row.value, unit: measure.canonicalUnit },
      }));
    },
  });
}
