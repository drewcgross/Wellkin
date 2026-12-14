import type { Capabilities } from "@wellkin/client";
import type { TextDescriptor } from "@wellkin/core";

export type Measure = Capabilities["modules.biometrics.listMeasures"]["output"]["items"][number];
export type CustomMeasure = Extract<Measure, { origin: "custom" }>;
export type Reading = Capabilities["modules.biometrics.listReadings"]["output"]["items"][number];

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
