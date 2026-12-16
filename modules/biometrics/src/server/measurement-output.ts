import { Dimension } from "@wellkin/core";
import { z } from "zod";
import { describeMeasurement, MeasurementCategory, MeasurementOrigin } from "../catalogue.ts";
import { describeCustomMeasurement, type ReadingPresence } from "../custom-measurement.ts";
import { CUSTOM_DIMENSIONS } from "../custom-quantity.ts";
import { RECORDED } from "../derived.ts";
import type { UsableMeasurement } from "./measurements.ts";

// How capabilities describe a measurement. A standard measurement's name and description are UI text keys;
// a custom measurement's are the user's own text, so the two origins carry different fields.

const quantity = z.object({ value: z.number(), unit: z.string() });

const shared = {
  id: z.string().meta({
    description:
      "Stable measurement id: kebab-case for a standard measurement (`body-fat`), a UUID for a custom one.",
  }),
  hasReadings: z.boolean().meta({
    description: "Whether the user has a reading of the measurement (deleted ones aside).",
  }),
  hasEarlierReadings: z.boolean().meta({
    description:
      "Whether the user has readings of the measurement under an earlier definition: kept and listed, but left out of its metric values and charts.",
  }),
  definition: z.string().nullable().meta({
    description:
      "The id of the measurement's current definition; a reading under another was assessed under an earlier one. Null for a derived measurement, which is calculated, never recorded.",
  }),
  canonicalUnit: z.string().meta({
    description: "The unit readings are stored and returned in; `scale:<min>-<max>` for a scale.",
  }),
  precision: z
    .record(z.string(), z.number())
    .meta({ description: "Display step per unit the measurement can be shown in." }),
  limits: z.object({ min: quantity, max: quantity }),
  minChartSpan: quantity,
  recordable: z.boolean().meta({
    description: "False for a derived measurement: Wellkin calculates it, so it can't be recorded.",
  }),
  inputs: z.array(z.string()).meta({
    description:
      "The measurements a derived measurement is calculated from, e.g. `weight` and `height` for `bmi`; empty for a recorded measurement.",
  }),
};

const standardMeasurementOutput = z.object({
  origin: z
    .literal(MeasurementOrigin.Standard)
    .meta({ description: "A catalogue measurement, recorded or derived." }),
  category: z.enum(MeasurementCategory),
  nameKey: z.string().meta({ description: "UI text catalogue key of the measurement's name." }),
  descriptionKey: z
    .string()
    .meta({ description: "UI text catalogue key of what the measurement is." }),
  dimension: z.enum(Dimension).nullable().meta({
    description:
      "What the values measurement; null for a measurement rated on a scale, whose values are whole numbers within its limits.",
  }),
  scale: z
    .object({
      min: z.number().int(),
      max: z.number().int(),
      lowLabelKey: z.string().nullable(),
      highLabelKey: z.string().nullable(),
    })
    .nullable()
    .meta({
      description:
        "For a measurement rated on a scale: its bounds, inclusive, and the UI text keys of the labels saying what its low and high ends mean; null for a quantity.",
    }),
  ...shared,
});

/** A custom measurement (always recorded) as `createMeasurement`, `editMeasurement` and `listMeasurements` return it. */
export const customMeasurementOutput = z.object({
  origin: z.literal(MeasurementOrigin.Custom).meta({ description: "A measurement the user made." }),
  name: z.string().meta({ description: "The user's own name for it, as typed." }),
  description: z
    .string()
    .meta({ description: "The user's own description, as typed; may be empty." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to edit it." }),
  dimension: z.enum(CUSTOM_DIMENSIONS).nullable().meta({
    description: "What the values measurement; null for a measurement rated on a scale.",
  }),
  scale: z
    .object({
      min: z.number().int(),
      max: z.number().int(),
      lowLabel: z.string().nullable(),
      highLabel: z.string().nullable(),
    })
    .nullable()
    .meta({
      description:
        "For a measurement rated on a scale: its current bounds, inclusive, and the user's own labels for its low and high ends, if any; null for a quantity.",
    }),
  ...shared,
});

export const measurementOutput = z.discriminatedUnion("origin", [
  standardMeasurementOutput,
  customMeasurementOutput,
]);

/** `usable`, whose current definition is `definition`, as capabilities describe it. */
export function measurementFrom(
  usable: UsableMeasurement,
  presence: ReadingPresence,
  definition: string,
) {
  return usable.origin === MeasurementOrigin.Standard
    ? { ...describeMeasurement(usable.entry, presence, definition), ...RECORDED }
    : describeCustomMeasurement(usable.custom, presence);
}
