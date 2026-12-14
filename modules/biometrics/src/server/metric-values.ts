import {
  assertWithinMetricCap,
  defineCapability,
  type DeclaredMetric,
  METRIC_VALUES_CAP,
  MetricKind,
  metricValuesInput,
  metricValuesOutput,
} from "@wellkin/core/server";
import { and, asc, desc, eq, gte, isNull, lt } from "drizzle-orm";
import { z } from "zod";
import { catalogueUnit, type ConfiguredMeasure, isScale, metricIdOf } from "../catalogue.ts";
import { DERIVED_MEASURES } from "../derived.ts";
import { derivedMetricValues } from "./derived-inputs.ts";
import { measureDefinition, reading, recording } from "./schema.ts";

const METRIC_VALUES = "modules.biometrics.metricValues";

/**
 * The metrics Biometrics offers: one metric per configured and per derived measure, a scale metric
 * for a measure rated on a scale and a `level` metric otherwise.
 */
export function biometricsMetrics(measures: readonly ConfiguredMeasure[]): DeclaredMetric[] {
  return [
    ...measures.map(
      (measure): DeclaredMetric =>
        isScale(measure)
          ? {
              id: metricIdOf(measure.id),
              name: measure.nameKey,
              scale: measure.scale,
              values: METRIC_VALUES,
            }
          : {
              id: metricIdOf(measure.id),
              name: measure.nameKey,
              dimension: measure.dimension,
              canonicalUnit: measure.canonicalUnit,
              precision: measure.precision,
              limits: measure.limits,
              kind: MetricKind.Level,
              values: METRIC_VALUES,
            },
    ),
    ...DERIVED_MEASURES.map(
      (measure): DeclaredMetric => ({
        id: metricIdOf(measure.id),
        name: measure.nameKey,
        dimension: measure.dimension,
        canonicalUnit: measure.canonicalUnit,
        precision: measure.precision,
        limits: measure.limits,
        kind: MetricKind.Level,
        values: METRIC_VALUES,
      }),
    ),
  ];
}

/** `modules.biometrics.metricValues`: a measure's readings in core's metric shape. */
export function metricValues(measures: readonly ConfiguredMeasure[]) {
  const byMetricId = new Map(measures.map((measure) => [metricIdOf(measure.id), measure]));
  const derivedByMetricId = new Map(
    DERIVED_MEASURES.map((measure) => [metricIdOf(measure.id), measure]),
  );

  return defineCapability({
    id: METRIC_VALUES,
    kind: "query",
    description: `Return the user's readings of a Biometrics metric (one per measure, e.g. \`modules.biometrics.weight\`) collected from \`from\` (inclusive) to \`to\` (exclusive), oldest first (only the newest \`last\` if given), as raw points in the measure's canonical unit (a scale's unit, \`scale:<min>-<max>\`, for a measure rated on a scale), by when their recordings were collected. Only readings under the measure's current definition count. A derived measure's metric (e.g. \`modules.biometrics.bmi\`) has a point at each of its inputs' readings' times once every input has a reading, calculated from each input's latest reading at or before it, however old. Unpaged: a window holding more than ${METRIC_VALUES_CAP} points fails with \`rule_violation\` (\`too_many_points\`); narrow it. Deleted readings are excluded.`,
    input: metricValuesInput.extend({
      metricId: z
        .enum([...byMetricId.keys(), ...derivedByMetricId.keys()])
        .meta({ description: "The metric id, e.g. `modules.biometrics.weight`." }),
    }),
    output: metricValuesOutput,
    async handler(ctx, { metricId, from, to, last }) {
      const derived = derivedByMetricId.get(metricId);
      if (derived) return derivedMetricValues(ctx, derived, { from, to, last });
      const measure = byMetricId.get(metricId);
      if (!measure) throw new Error(`Metric ${metricId} passed validation but is not configured`);
      const rows = await ctx.db
        .select({ takenAt: recording.takenAt, value: reading.value })
        .from(reading)
        .innerJoin(recording, eq(recording.id, reading.recordingId))
        // Only readings under the measure's current definition are its values (ADR 0007).
        .innerJoin(
          measureDefinition,
          and(eq(measureDefinition.id, reading.definitionId), eq(measureDefinition.current, true)),
        )
        .where(
          and(
            eq(reading.userId, ctx.userId),
            eq(reading.measureId, measure.id),
            isNull(reading.deletedAt),
            from === undefined ? undefined : gte(recording.takenAt, new Date(from)),
            to === undefined ? undefined : lt(recording.takenAt, new Date(to)),
          ),
        )
        .orderBy(
          ...(last === undefined
            ? [asc(recording.takenAt), asc(reading.id)]
            : [desc(recording.takenAt), desc(reading.id)]),
        )
        // One over the cap tells a full window from an overfull one; `last` is within the cap.
        .limit(last ?? METRIC_VALUES_CAP + 1);
      assertWithinMetricCap(rows.length);
      const oldestFirst = last === undefined ? rows : rows.toReversed();
      return oldestFirst.map((row) => ({
        takenAt: row.takenAt.toISOString(),
        value: { value: row.value, unit: catalogueUnit(measure) },
      }));
    },
  });
}
