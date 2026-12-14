import { defineCapability } from "@wellkin/core/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { type ConfiguredMeasure, MeasureOrigin } from "../catalogue.ts";
import { DERIVED_MEASURES, describeDerivedMeasure } from "../derived.ts";
import { measureFrom, measureOutput } from "./measure-output.ts";
import { usableMeasures } from "./measures.ts";
import { reading } from "./schema.ts";

/** `modules.biometrics.listMeasures`, over the catalogue as configured for this deployment. */
export function listMeasures(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.listMeasures",
    kind: "query",
    description:
      "List the measures the user can see: the standard measures Wellkin tracks (body size and composition, cardiovascular, respiratory, body temperature, and subjective ratings such as pain on a 0–10 scale), in catalogue order, grouped by category, then the derived measures Wellkin calculates from them (BMI, waist-to-height and waist-to-hip ratios), then the user's own custom measures, oldest first. For each: its id, origin, whether the user has any reading of it (for a derived measure: of each of its inputs, so it has a value), its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, for a scale its bounds and end labels, whether it can be recorded, and the measures a derived measure is calculated from. A standard or derived measure has a category and the UI text keys of its name and description; a custom measure has no category, the user's own name and description, and a version. Values are in the canonical unit. Listing a measure never means it is recommended.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(measureOutput) }),
    async handler(ctx) {
      // At most one row per measure the user can see.
      const recorded = await ctx.db
        .selectDistinct({ measureId: reading.measureId })
        .from(reading)
        .where(and(eq(reading.userId, ctx.userId), isNull(reading.deletedAt)));
      const withReadings = new Set<string>(recorded.map(({ measureId }) => measureId));
      const usable = [...(await usableMeasures(ctx, measures)).values()];
      const describe = (origin: MeasureOrigin) =>
        usable
          .filter((measure) => measure.origin === origin)
          .map((measure) => measureFrom(measure, withReadings.has(measure.id)));
      return {
        items: [
          ...describe(MeasureOrigin.Standard),
          ...DERIVED_MEASURES.map((entry) =>
            describeDerivedMeasure(
              entry,
              entry.inputs.every((input) => withReadings.has(input)),
            ),
          ),
          ...describe(MeasureOrigin.Custom),
        ],
      };
    },
  });
}
