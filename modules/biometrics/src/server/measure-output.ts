import { Dimension } from "@wellkin/core";
import { z } from "zod";
import { describeMeasure, MeasureCategory, MeasureOrigin } from "../catalogue.ts";
import { describeCustomMeasure, type ReadingPresence } from "../custom-measure.ts";
import { CUSTOM_DIMENSIONS } from "../custom-quantity.ts";
import { RECORDED } from "../derived.ts";
import type { UsableMeasure } from "./measures.ts";

// How capabilities describe a measure. A standard measure's name and description are UI text keys;
// a custom measure's are the user's own text, so the two origins carry different fields.

const quantity = z.object({ value: z.number(), unit: z.string() });

const shared = {
  id: z.string().meta({
    description:
      "Stable measure id: kebab-case for a standard measure (`body-fat`), a UUID for a custom one.",
  }),
  hasReadings: z
    .boolean()
    .meta({ description: "Whether the user has a reading of the measure (deleted ones aside)." }),
  hasEarlierReadings: z.boolean().meta({
    description:
      "Whether the user has readings of the measure under an earlier definition: kept and listed, but left out of its metric values and charts.",
  }),
  definition: z.string().nullable().meta({
    description:
      "The id of the measure's current definition; a reading under another was assessed under an earlier one. Null for a derived measure, which is calculated, never recorded.",
  }),
  canonicalUnit: z.string().meta({
    description: "The unit readings are stored and returned in; `scale:<min>-<max>` for a scale.",
  }),
  precision: z
    .record(z.string(), z.number())
    .meta({ description: "Display step per unit the measure can be shown in." }),
  limits: z.object({ min: quantity, max: quantity }),
  minChartSpan: quantity,
  recordable: z.boolean().meta({
    description: "False for a derived measure: Wellkin calculates it, so it can't be recorded.",
  }),
  inputs: z.array(z.string()).meta({
    description:
      "The measures a derived measure is calculated from, e.g. `weight` and `height` for `bmi`; empty for a recorded measure.",
  }),
};

const standardMeasureOutput = z.object({
  origin: z
    .literal(MeasureOrigin.Standard)
    .meta({ description: "A catalogue measure, recorded or derived." }),
  category: z.enum(MeasureCategory),
  nameKey: z.string().meta({ description: "UI text catalogue key of the measure's name." }),
  descriptionKey: z.string().meta({ description: "UI text catalogue key of what the measure is." }),
  dimension: z.enum(Dimension).nullable().meta({
    description:
      "What the values measure; null for a measure rated on a scale, whose values are whole numbers within its limits.",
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
        "For a measure rated on a scale: its bounds, inclusive, and the UI text keys of the labels saying what its low and high ends mean; null for a quantity.",
    }),
  ...shared,
});

/** A custom measure (always recorded) as `createMeasure`, `editMeasure` and `listMeasures` return it. */
export const customMeasureOutput = z.object({
  origin: z.literal(MeasureOrigin.Custom).meta({ description: "A measure the user made." }),
  name: z.string().meta({ description: "The user's own name for it, as typed." }),
  description: z
    .string()
    .meta({ description: "The user's own description, as typed; may be empty." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to edit it." }),
  dimension: z.enum(CUSTOM_DIMENSIONS).nullable().meta({
    description: "What the values measure; null for a measure rated on a scale.",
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
        "For a measure rated on a scale: its current bounds, inclusive, and the user's own labels for its low and high ends, if any; null for a quantity.",
    }),
  ...shared,
});

export const measureOutput = z.discriminatedUnion("origin", [
  standardMeasureOutput,
  customMeasureOutput,
]);

/** `usable`, whose current definition is `definition`, as capabilities describe it. */
export function measureFrom(usable: UsableMeasure, presence: ReadingPresence, definition: string) {
  return usable.origin === MeasureOrigin.Standard
    ? { ...describeMeasure(usable.entry, presence, definition), ...RECORDED }
    : describeCustomMeasure(usable.custom, presence);
}
