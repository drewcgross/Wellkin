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
import { type ConfiguredMeasurement, isScale, metricIdOf } from "../catalogue.ts";
import { DERIVED_MEASUREMENTS } from "../derived.ts";
import { derivedMetricValues } from "./derived-inputs.ts";
import { noSuchMeasurement, usableMeasurements } from "./measurements.ts";
import { measurementDefinition, reading, recording } from "./schema.ts";

export const METRIC_VALUES = "modules.biometrics.metricValues";
const METRIC_PREFIX = metricIdOf("");

/**
 * The metrics Biometrics offers: one metric per configured and per derived measurement, a scale metric
 * for a measurement rated on a scale and a `level` metric otherwise.
 */
export function biometricsMetrics(
  measurements: readonly ConfiguredMeasurement[],
): DeclaredMetric[] {
  return [
    ...measurements.map(
      (measurement): DeclaredMetric =>
        isScale(measurement)
          ? {
              id: metricIdOf(measurement.id),
              name: measurement.nameKey,
              scale: measurement.scale,
              values: METRIC_VALUES,
            }
          : {
              id: metricIdOf(measurement.id),
              name: measurement.nameKey,
              dimension: measurement.dimension,
              canonicalUnit: measurement.canonicalUnit,
              precision: measurement.precision,
              limits: measurement.limits,
              kind: MetricKind.Level,
              values: METRIC_VALUES,
            },
    ),
    ...DERIVED_MEASUREMENTS.map(
      (measurement): DeclaredMetric => ({
        id: metricIdOf(measurement.id),
        name: measurement.nameKey,
        dimension: measurement.dimension,
        canonicalUnit: measurement.canonicalUnit,
        precision: measurement.precision,
        limits: measurement.limits,
        kind: MetricKind.Level,
        values: METRIC_VALUES,
      }),
    ),
  ];
}

/** `modules.biometrics.metricValues`: a measurement's readings in core's metric shape. */
export function metricValues(measurements: readonly ConfiguredMeasurement[]) {
  const derivedByMetricId = new Map(
    DERIVED_MEASUREMENTS.map((measurement) => [metricIdOf(measurement.id), measurement]),
  );

  return defineCapability({
    id: METRIC_VALUES,
    kind: "query",
    description: `Return the user's readings of a Biometrics metric (one per measurement, standard or the user's own, e.g. \`modules.biometrics.weight\`) collected from \`from\` (inclusive) to \`to\` (exclusive), oldest first (only the newest \`last\` if given), as raw points in the measurement's canonical unit (a scale's unit, \`scale:<min>-<max>\`, for a measurement rated on a scale), by when their recordings were collected. Only readings under the measurement's current definition count. A derived measurement's metric (e.g. \`modules.biometrics.bmi\`) has a point at each of its inputs' readings' times once every input has a reading, calculated from each input's latest reading at or before it, however old. Unpaged: a window holding more than ${METRIC_VALUES_CAP} points fails with \`rule_violation\` (\`too_many_points\`); narrow it. Deleted readings are excluded. Fails with invalid_input on \`metricId\` for a metric that is not Biometrics' or is of another user's measurement.`,
    input: metricValuesInput,
    output: metricValuesOutput,
    async handler(ctx, { metricId, from, to, last }) {
      const derived = derivedByMetricId.get(metricId);
      if (derived) return derivedMetricValues(ctx, derived, { from, to, last });
      const measurementId = metricId.startsWith(METRIC_PREFIX)
        ? metricId.slice(METRIC_PREFIX.length)
        : undefined;
      const found =
        measurementId === undefined
          ? undefined
          : (await usableMeasurements(ctx, measurements, [measurementId])).get(measurementId);
      if (!found) throw noSuchMeasurement([["metricId"]]);
      const measurement = found;
      const rows = await ctx.db
        .select({ takenAt: recording.takenAt, value: reading.value })
        .from(reading)
        .innerJoin(recording, eq(recording.id, reading.recordingId))
        // Only readings under the measurement's current definition are its values (ADR 0007).
        .innerJoin(
          measurementDefinition,
          and(
            eq(measurementDefinition.id, reading.definitionId),
            eq(measurementDefinition.current, true),
          ),
        )
        .where(
          and(
            eq(reading.userId, ctx.userId),
            eq(reading.measurementId, measurement.id),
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
        value: { value: row.value, unit: measurement.unit },
      }));
    },
  });
}
