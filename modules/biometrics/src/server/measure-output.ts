import { Dimension } from "@wellkin/core";
import { z } from "zod";
import { describeMeasure, MeasureCategory, MeasureOrigin } from "../catalogue.ts";
import { describeCustomMeasure } from "../custom-measure.ts";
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
  dimension: z.enum(Dimension),
  canonicalUnit: z.string().meta({ description: "The unit readings are stored and returned in." }),
  precision: z
    .record(z.string(), z.number())
    .meta({ description: "Display step per unit the measure can be shown in." }),
  limits: z.object({ min: quantity, max: quantity }),
  minChartSpan: quantity,
};

const standardMeasureOutput = z.object({
  origin: z.literal(MeasureOrigin.Standard).meta({ description: "A catalogue measure." }),
  category: z.enum(MeasureCategory),
  nameKey: z.string().meta({ description: "UI text catalogue key of the measure's name." }),
  descriptionKey: z.string().meta({ description: "UI text catalogue key of what the measure is." }),
  ...shared,
});

/** A custom measure as `createMeasure`, `editMeasure` and `listMeasures` return it. */
export const customMeasureOutput = z.object({
  origin: z.literal(MeasureOrigin.Custom).meta({ description: "A measure the user made." }),
  name: z.string().meta({ description: "The user's own name for it, as typed." }),
  description: z
    .string()
    .meta({ description: "The user's own description, as typed; may be empty." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to edit it." }),
  ...shared,
});

export const measureOutput = z.discriminatedUnion("origin", [
  standardMeasureOutput,
  customMeasureOutput,
]);

/** `usable` as capabilities describe it. */
export function measureFrom(usable: UsableMeasure, hasReadings: boolean) {
  return usable.origin === MeasureOrigin.Standard
    ? describeMeasure(usable.entry, hasReadings)
    : describeCustomMeasure(usable.custom, hasReadings);
}
