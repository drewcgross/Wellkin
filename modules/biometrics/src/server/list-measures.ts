import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { NO_READINGS } from "../custom-measure.ts";
import { currentDefinitions } from "./definitions.ts";
import { measureFrom, measureOutput } from "./measure-output.ts";
import { readingPresence, usableMeasures } from "./measures.ts";

/** `modules.biometrics.listMeasures`, over the catalogue as configured for this deployment. */
export function listMeasures(measures: readonly ConfiguredMeasure[]) {
  return defineCapability({
    id: "modules.biometrics.listMeasures",
    kind: "query",
    description:
      "List the measures the user can record: the standard measures Wellkin tracks (body size and composition, cardiovascular, respiratory, body temperature, and subjective ratings such as pain on a 0–10 scale), in catalogue order, grouped by category, then the user's own custom measures, oldest first. For each: its id, origin, whether the user has any reading of it and any under an earlier definition, its current definition's id, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, and for a scale its bounds and end labels. A standard measure has a category and the UI text keys of its name and description; a custom measure has no category, the user's own name and description, and a version. Values are in the canonical unit. Listing a measure never means it is recommended.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(measureOutput) }),
    async handler(ctx) {
      const presence = await readingPresence(ctx);
      const usable = [...(await usableMeasures(ctx, measures)).values()];
      const definitions = await currentDefinitions(
        ctx,
        usable.map(({ id }) => id),
      );
      return {
        items: usable.map((measure) => {
          const definition = definitions.get(measure.id);
          if (!definition) throw new Error(`Measure ${measure.id} has no current definition`);
          return measureFrom(measure, presence.get(measure.id) ?? NO_READINGS, definition.id);
        }),
      };
    },
  });
}
