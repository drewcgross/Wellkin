import { Dimension } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { describeMeasure, type ConfiguredMeasure } from "../catalogue.ts";

const quantity = z.object({ value: z.number(), unit: z.string() });

const measureDescription = (ids: readonly string[]) =>
  z.object({
    id: z.enum(ids).meta({ description: "Stable measure id, e.g. `body-fat`." }),
    nameKey: z.string().meta({ description: "UI text catalogue key of the measure's name." }),
    dimension: z.enum(Dimension).nullable().meta({
      description:
        "What the values measure; null for a measure rated on a scale, whose values are whole numbers within its limits.",
    }),
    canonicalUnit: z.string().meta({
      description: "The unit readings are stored and returned in; `scale:<min>-<max>` for a scale.",
    }),
    precision: z
      .record(z.string(), z.number())
      .meta({ description: "Display step per unit the measure can be shown in." }),
    limits: z.object({ min: quantity, max: quantity }),
    minChartSpan: quantity,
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
  });

/** `modules.biometrics.listMeasures`, over the catalogue as configured for this deployment. */
export function listMeasures(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.listMeasures",
    kind: "query",
    description:
      "List the standard measures Wellkin tracks (body size and composition, cardiovascular, respiratory, body temperature, and subjective ratings such as pain on a 0–10 scale), in catalogue order, grouped by category: for each, its id, the UI text key of its name, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, and for a scale its bounds and end labels. Values are in the canonical unit.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(measureDescription(measures.map(({ id }) => id))) }),
    async handler() {
      return { items: measures.map(describeMeasure) };
    },
  });
}
