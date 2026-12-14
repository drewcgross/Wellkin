import {
  assertWithinMetricCap,
  type CapabilityContext,
  METRIC_VALUES_CAP,
  type MetricValuesInput,
  type MetricValuesOutput,
} from "@wellkin/core/server";
import { and, asc, desc, eq, gte, isNull, lt, lte } from "drizzle-orm";
import type { MeasureId } from "../catalogue.ts";
import { type AnyDerivedMeasure, derivedSeries, type InputReading } from "../derived.ts";
import { measureDefinition, reading, recording } from "./schema.ts";

// Reads a derived measure's inputs: the caller's live readings under each input's current
// definition, by when their recordings were collected (spec #51 "Derived measures").

interface Window {
  /** Collected at or after. */
  from?: Date | undefined;
  /** Collected before. */
  to?: Date | undefined;
  /** Collected at or before. */
  until?: Date | undefined;
}

/** One input's readings in `window`, the oldest or newest `limit` of them. */
export async function inputReadings(
  ctx: CapabilityContext<"user">,
  measureId: MeasureId,
  { from, to, until }: Window,
  { newest, limit }: { newest: boolean; limit: number },
): Promise<InputReading[]> {
  return ctx.db
    .select({ id: reading.id, takenAt: recording.takenAt, value: reading.value })
    .from(reading)
    .innerJoin(recording, eq(recording.id, reading.recordingId))
    .innerJoin(
      measureDefinition,
      and(eq(measureDefinition.id, reading.definitionId), eq(measureDefinition.current, true)),
    )
    .where(
      and(
        eq(reading.userId, ctx.userId),
        eq(reading.measureId, measureId),
        isNull(reading.deletedAt),
        from === undefined ? undefined : gte(recording.takenAt, from),
        to === undefined ? undefined : lt(recording.takenAt, to),
        until === undefined ? undefined : lte(recording.takenAt, until),
      ),
    )
    .orderBy(
      ...(newest
        ? [desc(recording.takenAt), desc(reading.id)]
        : [asc(recording.takenAt), asc(reading.id)]),
    )
    .limit(limit);
}

/**
 * Each input's latest reading at or before `until` (or its latest), by input: all a derived
 * value at that time needs.
 */
export async function latestInputs(
  ctx: CapabilityContext<"user">,
  measure: AnyDerivedMeasure,
  until: Date | undefined,
): Promise<Map<string, InputReading[]>> {
  const byInput = new Map<string, InputReading[]>();
  for (const input of measure.inputs) {
    byInput.set(input, await inputReadings(ctx, input, { until }, { newest: true, limit: 1 }));
  }
  return byInput;
}

/**
 * A derived measure's metric values in core's shape. Its points are at input readings' times, so
 * only readings in the window make points, while each input's latest reading before it still
 * counts as an input. With `last`, each input's newest `last` readings hold every input of the
 * newest `last` points. A window with more than the cap of one input's readings fails.
 */
export async function derivedMetricValues(
  ctx: CapabilityContext<"user">,
  measure: AnyDerivedMeasure,
  { from, to, last }: Omit<MetricValuesInput, "metricId">,
): Promise<MetricValuesOutput> {
  const window = {
    from: from === undefined ? undefined : new Date(from),
    to: to === undefined ? undefined : new Date(to),
  };
  const byInput = new Map<string, InputReading[]>();
  for (const input of measure.inputs) {
    if (last !== undefined) {
      byInput.set(
        input,
        await inputReadings(ctx, input, { to: window.to }, { newest: true, limit: last }),
      );
      continue;
    }
    const before =
      window.from === undefined
        ? []
        : await inputReadings(ctx, input, { to: window.from }, { newest: true, limit: 1 });
    const within = await inputReadings(ctx, input, window, {
      newest: false,
      limit: METRIC_VALUES_CAP + 1,
    });
    // One input's readings over the cap is a window too wide to answer.
    if (within.length > METRIC_VALUES_CAP) assertWithinMetricCap(within.length);
    byInput.set(input, [...before, ...within]);
  }
  const points = derivedSeries(measure, byInput).filter(
    ({ takenAt }) => window.from === undefined || takenAt.getTime() >= window.from.getTime(),
  );
  assertWithinMetricCap(points.length);
  return (last === undefined ? points : points.slice(-last)).map(({ takenAt, value }) => ({
    takenAt: takenAt.toISOString(),
    value: { value, unit: measure.canonicalUnit },
  }));
}
