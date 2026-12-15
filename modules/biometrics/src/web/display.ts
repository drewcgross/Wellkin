import type { Capabilities } from "@wellkin/client";
import { scaleBoundsOf, type TextDescriptor } from "@wellkin/core";

export type Measure = Capabilities["modules.biometrics.listMeasures"]["output"]["items"][number];
export type CustomMeasure = Extract<Measure, { origin: "custom" }>;
export type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];
export type DerivedValue = Capabilities["modules.biometrics.getDerivedValue"]["output"];

/** A measure readings can be recorded for: every measure but a derived one. */
export type RecordedMeasure = Measure & {
  id: Capabilities["modules.biometrics.listReadings"]["input"]["measure"];
};
/** A measure Wellkin calculates from other measures' readings; it has none of its own. */
export type DerivedMeasure = Measure & {
  id: Capabilities["modules.biometrics.getDerivedValue"]["input"]["measure"];
};

export const isRecorded = (measure: Measure): measure is RecordedMeasure => measure.recordable;
export const isDerived = (measure: Measure): measure is DerivedMeasure => !measure.recordable;

// A custom measure's name and description are the user's own text: shown as typed, never looked up
// in the catalogue, through a message that is only that text.
const asTyped = (text: string): TextDescriptor => ({
  key: "modules.biometrics.userText",
  values: { text },
});

/** A measure's name as UI text. */
export const measureName = (measure: Measure): TextDescriptor =>
  measure.origin === "standard" ? { key: measure.nameKey } : asTyped(measure.name);

/** What a measure is, as UI text; a custom measure's may be empty. */
export const measureDescription = (measure: Measure): TextDescriptor =>
  measure.origin === "standard" ? { key: measure.descriptionKey } : asTyped(measure.description);

/** A measure's scale with its end labels as UI text, or null for a quantity. */
export function scaleOf(measure: Measure) {
  const { scale } = measure;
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

/** Whether `reading` was assessed under a definition of its measure other than the current one. */
export const isEarlierDefinition = (measure: Measure, reading: Pick<Reading, "definition">) =>
  reading.definition !== measure.definition;

/**
 * `measure` as `reading` was assessed (ADR 0007): a reading under an earlier scale keeps that
 * scale's bounds, so it is shown, checked and corrected on them, never rescaled. Its end labels
 * are not known, so it has none.
 */
export function asAssessed(
  measure: Measure,
  reading: Pick<Reading, "definition" | "value">,
): Measure {
  const { unit } = reading.value;
  const bounds = scaleBoundsOf(unit);
  if (!isEarlierDefinition(measure, reading) || unit === measure.canonicalUnit || !bounds) {
    return measure;
  }
  const inUnit = (value: number) => ({ value, unit });
  const assessed = {
    canonicalUnit: unit,
    dimension: null,
    precision: { [unit]: 1 },
    limits: { min: inUnit(bounds.min), max: inUnit(bounds.max) },
    minChartSpan: inUnit(bounds.max - bounds.min),
  };
  return measure.origin === "standard"
    ? { ...measure, ...assessed, scale: { ...bounds, lowLabelKey: null, highLabelKey: null } }
    : { ...measure, ...assessed, scale: { ...bounds, lowLabel: null, highLabel: null } };
}

/**
 * How history labels a reading under an earlier definition: the scale it was rated on; null for a
 * reading under the current definition.
 */
export function definitionLabel(
  measure: Measure,
  reading: Pick<Reading, "definition" | "value">,
): TextDescriptor | null {
  if (!isEarlierDefinition(measure, reading)) return null;
  const bounds = scaleBoundsOf(reading.value.unit);
  return bounds
    ? {
        key: "modules.biometrics.definition.earlierScale",
        values: { min: String(bounds.min), max: String(bounds.max) },
      }
    : { key: "modules.biometrics.definition.earlier" };
}

/**
 * A check-in's or tracking group's measures by name, in its order. A member the catalogue no
 * longer has is left out.
 */
export const namedMembers = (
  ids: readonly string[],
  measures: readonly Measure[],
  text: (descriptor: TextDescriptor) => string,
): { id: string; name: string }[] =>
  ids.flatMap((id) => {
    const measure = measures.find((known) => known.id === id);
    return measure ? [{ id, name: text(measureName(measure)) }] : [];
  });
