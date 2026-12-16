import {
  assertWithinMetricCap,
  type CapabilityContext,
  METRIC_VALUES_CAP,
  type MetricValuesInput,
  type MetricValuesOutput,
} from "@wellkin/core/server";
import { and, asc, eq, gte, inArray, isNull, lt, lte, sql } from "drizzle-orm";
import type { MeasurementId } from "../catalogue.ts";
import { type AnyDerivedMeasurement, derivedSeries, type InputReading } from "../derived.ts";
import { measurementDefinition, reading, recording } from "./schema.ts";

// Reads a derived measurement's inputs: the user's live readings under each input's current
// definition, by when their recordings were collected.

interface Window {
  /** Collected at or after. */
  from?: Date | undefined;
  /** Collected before. */
  to?: Date | undefined;
  /** Collected at or before. */
  until?: Date | undefined;
}

/**
 * Each of `measurementIds`' readings in `window`, the oldest or newest `limit` of each, by measurement id
 * (in that order: newest first when `newest`). One set-based query for every input.
 */
export async function inputReadings(
  ctx: CapabilityContext<"user">,
  measurementIds: readonly MeasurementId[],
  { from, to, until }: Window,
  { newest, limit }: { newest: boolean; limit: number },
): Promise<Map<string, InputReading[]>> {
  const order = newest
    ? sql`${recording.takenAt} DESC, ${reading.id} DESC`
    : sql`${recording.takenAt} ASC, ${reading.id} ASC`;
  const ranked = ctx.db
    .select({
      id: reading.id,
      measurementId: reading.measurementId,
      takenAt: recording.takenAt,
      value: reading.value,
      rank: sql<number>`row_number() OVER (PARTITION BY ${reading.measurementId} ORDER BY ${order})`.as(
        "rank",
      ),
    })
    .from(reading)
    .innerJoin(recording, eq(recording.id, reading.recordingId))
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
        inArray(reading.measurementId, [...measurementIds]),
        isNull(reading.deletedAt),
        from === undefined ? undefined : gte(recording.takenAt, from),
        to === undefined ? undefined : lt(recording.takenAt, to),
        until === undefined ? undefined : lte(recording.takenAt, until),
      ),
    )
    .as("ranked");
  const rows = await ctx.db
    .select({
      id: ranked.id,
      measurementId: ranked.measurementId,
      takenAt: ranked.takenAt,
      value: ranked.value,
    })
    .from(ranked)
    .where(lte(ranked.rank, limit))
    .orderBy(asc(ranked.measurementId), asc(ranked.rank));
  const byInput = new Map<string, InputReading[]>(measurementIds.map((id) => [id, []]));
  for (const { measurementId, ...input } of rows) byInput.get(measurementId)?.push(input);
  return byInput;
}

/**
 * Each input's latest reading at or before `until` (or its latest), by input: all a derived
 * value at that time needs.
 */
export function latestInputs(
  ctx: CapabilityContext<"user">,
  measurement: AnyDerivedMeasurement,
  until: Date | undefined,
): Promise<Map<string, InputReading[]>> {
  return inputReadings(ctx, measurement.inputs, { until }, { newest: true, limit: 1 });
}

/**
 * A derived measurement's metric values in core's shape. Its points are at input readings' times, so
 * only readings in the window make points, while each input's latest reading before it still
 * counts as an input. With `last`, each input's newest `last` readings hold every input of the
 * newest `last` points. A window with more than the cap of one input's readings fails.
 */
export async function derivedMetricValues(
  ctx: CapabilityContext<"user">,
  measurement: AnyDerivedMeasurement,
  { from, to, last }: Omit<MetricValuesInput, "metricId">,
): Promise<MetricValuesOutput> {
  const window = {
    from: from === undefined ? undefined : new Date(from),
    to: to === undefined ? undefined : new Date(to),
  };
  const byInput =
    last === undefined
      ? await windowInputs(ctx, measurement, window)
      : await inputReadings(
          ctx,
          measurement.inputs,
          { to: window.to },
          { newest: true, limit: last },
        );
  const points = derivedSeries(measurement, byInput).filter(
    ({ takenAt }) => window.from === undefined || takenAt.getTime() >= window.from.getTime(),
  );
  assertWithinMetricCap(points.length);
  return (last === undefined ? points : points.slice(-last)).map(({ takenAt, value }) => ({
    takenAt: takenAt.toISOString(),
    value: { value, unit: measurement.canonicalUnit },
  }));
}

/** Each input's readings in `window`, after its latest reading before the window. */
async function windowInputs(
  ctx: CapabilityContext<"user">,
  measurement: AnyDerivedMeasurement,
  window: { from: Date | undefined; to: Date | undefined },
): Promise<Map<string, InputReading[]>> {
  const before =
    window.from === undefined
      ? new Map<string, InputReading[]>()
      : await inputReadings(
          ctx,
          measurement.inputs,
          { to: window.from },
          { newest: true, limit: 1 },
        );
  const within = await inputReadings(ctx, measurement.inputs, window, {
    newest: false,
    limit: METRIC_VALUES_CAP + 1,
  });
  return new Map(
    measurement.inputs.map((input) => {
      const inWindow = within.get(input) ?? [];
      // One input's readings over the cap is a window too wide to answer.
      if (inWindow.length > METRIC_VALUES_CAP) assertWithinMetricCap(inWindow.length);
      return [input, [...(before.get(input) ?? []), ...inWindow]];
    }),
  );
}
