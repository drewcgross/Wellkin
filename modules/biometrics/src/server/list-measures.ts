import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { MeasureOrigin, type ConfiguredMeasure } from "../catalogue.ts";
import { NO_READINGS } from "../custom-measure.ts";
import { DERIVED_MEASURES, describeDerivedMeasure } from "../derived.ts";
import { currentDefinitions } from "./definitions.ts";
import { measureFrom, measureOutput } from "./measure-output.ts";
import { readingPresence, usableMeasures } from "./measures.ts";

/** `modules.biometrics.listMeasures`, over the catalogue as configured for this deployment. */
export function listMeasures(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.listMeasures",
    kind: "query",
    description:
      "List the measures the user can see: the standard measures Wellkin tracks (body size and composition, cardiovascular, respiratory, body temperature, and subjective ratings such as pain on a 0–10 scale), in catalogue order, grouped by category, then the derived measures Wellkin calculates from them (BMI, waist-to-height and waist-to-hip ratios), then the user's own custom measures, oldest first. For each: its id, origin, whether the user has any reading of it (for a derived measure: of each of its inputs, so it has a value) and any under an earlier definition, its current definition's id, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, for a scale its bounds and end labels, whether it can be recorded, and the measures a derived measure is calculated from. A standard measure has a category and the UI text keys of its name and description; a custom measure has no category, the user's own name and description, and a version. Values are in the canonical unit. Listing a measure never means it is recommended.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(measureOutput) }),
    async handler(ctx) {
      const presence = await readingPresence(ctx);
      const usable = [...(await usableMeasures(ctx, measures)).values()];
      const definitions = await currentDefinitions(
        ctx,
        usable.map(({ id }) => id),
      );
      const described = usable.map((measure) => {
        const definition = definitions.get(measure.id);
        if (!definition) throw new Error(`Measure ${measure.id} has no current definition`);
        return measureFrom(measure, presence.get(measure.id) ?? NO_READINGS, definition.id);
      });
      return {
        items: [
          ...described.filter(({ origin }) => origin === MeasureOrigin.Standard),
          ...DERIVED_MEASURES.map((entry) =>
            describeDerivedMeasure(
              entry,
              entry.inputs.every((input) => presence.get(input)?.hasReadings === true),
            ),
          ),
          ...described.filter(({ origin }) => origin === MeasureOrigin.Custom),
        ],
      };
    },
  });
}
