import type { Capabilities } from "@wellkin/client";
import { type QuantityDisplay, scaleBoundsOf, type TextDescriptor } from "@wellkin/core";
import type { ChartScale } from "@wellkin/core/web";

export type Measurement =
  Capabilities["modules.biometrics.listMeasurements"]["output"]["items"][number];
export type CustomMeasurement = Extract<Measurement, { origin: "custom" }>;
export type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
export type DerivedValue = Capabilities["modules.biometrics.getDerivedValue"]["output"];

/** A measurement readings can be recorded for: every measurement but a derived one. */
export type RecordedMeasurement = Measurement & {
  id: Capabilities["modules.biometrics.listReadings"]["input"]["measurement"];
};
/** A measurement Wellkin calculates from other measurements' readings; it has none of its own. */
export type DerivedMeasurement = Measurement & {
  id: Capabilities["modules.biometrics.getDerivedValue"]["input"]["measurement"];
};

export const isRecorded = (measurement: Measurement): measurement is RecordedMeasurement =>
  measurement.recordable;
export const isDerived = (measurement: Measurement): measurement is DerivedMeasurement =>
  !measurement.recordable;

// A custom measurement's name and description are the user's own text: shown as typed, never looked up
// in the catalogue, through a message that is only that text.
const asTyped = (text: string): TextDescriptor => ({
  key: "modules.biometrics.userText",
  values: { text },
});

/** A measurement's name as UI text. */
export const measurementName = (measurement: Measurement): TextDescriptor =>
  measurement.origin === "standard" ? { key: measurement.nameKey } : asTyped(measurement.name);

/** What a measurement is, as UI text; a custom measurement's may be empty. */
export const measurementDescription = (measurement: Measurement): TextDescriptor =>
  measurement.origin === "standard"
    ? { key: measurement.descriptionKey }
    : asTyped(measurement.description);

/** A measurement's scale with its end labels as UI text, or null for a quantity. */
export function scaleOf(measurement: Measurement) {
  const { scale } = measurement;
  if (!scale) return null;
  const ends =
    "lowLabelKey" in scale
      ? { low: keyText(scale.lowLabelKey), high: keyText(scale.highLabelKey) }
      : {
          low: scale.lowLabel === null ? null : asTyped(scale.lowLabel),
          high: scale.highLabel === null ? null : asTyped(scale.highLabel),
        };
  return { min: scale.min, max: scale.max, ...ends };
}

const keyText = (key: string | null): TextDescriptor | null => (key === null ? null : { key });

/** Whether `reading` was assessed under a definition of its measurement other than the current one. */
export const isEarlierDefinition = (
  measurement: Measurement,
  reading: Pick<Reading, "definition">,
) => reading.definition !== measurement.definition;

/**
 * `measurement` as `reading` was assessed (ADR 0007): a reading under an earlier scale keeps that
 * scale's bounds, so it is shown, checked and corrected on them, never rescaled. Its end labels
 * are not known, so it has none.
 */
export function asAssessed(
  measurement: Measurement,
  reading: Pick<Reading, "definition" | "value">,
): Measurement {
  const { unit } = reading.value;
  const bounds = scaleBoundsOf(unit);
  if (!isEarlierDefinition(measurement, reading) || unit === measurement.canonicalUnit || !bounds) {
    return measurement;
  }
  const inUnit = (value: number) => ({ value, unit });
  const assessed = {
    canonicalUnit: unit,
    dimension: null,
    precision: { [unit]: 1 },
    limits: { min: inUnit(bounds.min), max: inUnit(bounds.max) },
    minChartSpan: inUnit(bounds.max - bounds.min),
  };
  return measurement.origin === "standard"
    ? { ...measurement, ...assessed, scale: { ...bounds, lowLabelKey: null, highLabelKey: null } }
    : { ...measurement, ...assessed, scale: { ...bounds, lowLabel: null, highLabel: null } };
}

/**
 * How history labels a reading under an earlier definition: the scale it was rated on; null for a
 * reading under the current definition.
 */
export function definitionLabel(
  measurement: Measurement,
  reading: Pick<Reading, "definition" | "value">,
): TextDescriptor | null {
  if (!isEarlierDefinition(measurement, reading)) return null;
  const bounds = scaleBoundsOf(reading.value.unit);
  return bounds
    ? {
        key: "modules.biometrics.definition.earlierScale",
        values: { min: String(bounds.min), max: String(bounds.max) },
      }
    : { key: "modules.biometrics.definition.earlier" };
}

/**
 * A check-in's or tracking group's measurements by name, in its order. A member the catalogue no
 * longer has is left out.
 */
export const namedMembers = (
  ids: readonly string[],
  measurements: readonly Measurement[],
  text: (descriptor: TextDescriptor) => string,
): { id: string; name: string }[] =>
  ids.flatMap((id) => {
    const measurement = measurements.find((known) => known.id === id);
    return measurement ? [{ id, name: text(measurementName(measurement)) }] : [];
  });

/** The scale a measurement's points are charted and compared in, in the units shown. */
export const chartScaleOf = (
  measurement: Measurement,
  display: Pick<QuantityDisplay, "unit" | "step">,
): ChartScale => ({ unit: display.unit, step: display.step, minSpan: measurement.minChartSpan });
