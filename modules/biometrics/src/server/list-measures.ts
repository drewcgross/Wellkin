import { Dimension } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { describeMeasure, type ConfiguredMeasure } from "../catalogue.ts";
import { DERIVED_MEASURES, describeDerivedMeasure, RECORDED } from "../derived.ts";

const quantity = z.object({ value: z.number(), unit: z.string() });

const measureDescription = (ids: readonly string[]) =>
  z.object({
    id: z.enum(ids).meta({ description: "Stable measure id, e.g. `body-fat`." }),
    nameKey: z.string().meta({ description: "UI text catalogue key of the measure's name." }),
    dimension: z.enum(Dimension),
    canonicalUnit: z
      .string()
      .meta({ description: "The unit readings are stored and returned in." }),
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
  });

/** `modules.biometrics.listMeasures`, over the catalogue as configured for this deployment. */
export function listMeasures(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.listMeasures",
    kind: "query",
    description:
      "List the standard measures Wellkin tracks (body size and composition, cardiovascular, respiratory and body temperature), in catalogue order, grouped by category, then the derived measures Wellkin calculates from them (BMI, waist-to-height and waist-to-hip ratios): for each, its id, the UI text key of its name, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, whether it can be recorded, and the measures a derived measure is calculated from. Values are in the canonical unit.",
    input: z.strictObject({}),
    output: z.object({
      items: z.array(measureDescription([...measures, ...DERIVED_MEASURES].map(({ id }) => id))),
    }),
    async handler() {
      return {
        items: [
          ...measures.map((entry) => ({ ...describeMeasure(entry), ...RECORDED })),
          ...DERIVED_MEASURES.map(describeDerivedMeasure),
        ],
      };
    },
  });
}
