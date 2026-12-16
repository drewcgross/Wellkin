import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { MeasurementOrigin, type ConfiguredMeasurement } from "../catalogue.ts";
import { NO_READINGS } from "../custom-measurement.ts";
import { DERIVED_MEASUREMENTS, describeDerivedMeasurement } from "../derived.ts";
import { currentDefinitions } from "./definitions.ts";
import { measurementFrom, measurementOutput } from "./measurement-output.ts";
import { readingPresence, usableMeasurements } from "./measurements.ts";

/** `modules.biometrics.listMeasurements`, over the catalogue as configured for this deployment. */
export function listMeasurements(measurements: readonly ConfiguredMeasurement[]) {
  return defineCapability({
    id: "modules.biometrics.listMeasurements",
    kind: "query",
    description:
      "List the measurements the user can see: the standard measurements Wellkin tracks (body size and composition, cardiovascular, respiratory, body temperature, and subjective ratings such as pain on a 0–10 scale), in catalogue order, grouped by category, then the derived measurements Wellkin calculates from them (BMI, waist-to-height and waist-to-hip ratios), then the user's own custom measurements, oldest first. For each: its id, origin, whether the user has any reading of it (for a derived measurement: of each of its inputs, so it has a value) and any under an earlier definition, its current definition's id, its dimension and canonical unit, its display precision per unit, the plausible range a reading must fall within, the smallest y-axis span a chart of it shows, for a scale its bounds and end labels, whether it can be recorded, and the measurements a derived measurement is calculated from. A standard measurement has a category and the UI text keys of its name and description; a custom measurement has no category, the user's own name and description, and a version. Values are in the canonical unit. Listing a measurement never means it is recommended.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(measurementOutput) }),
    async handler(ctx) {
      const presence = await readingPresence(ctx);
      const usable = [...(await usableMeasurements(ctx, measurements)).values()];
      const definitions = await currentDefinitions(
        ctx,
        usable.map(({ id }) => id),
      );
      const described = usable.map((measurement) => {
        const definition = definitions.get(measurement.id);
        if (!definition) throw new Error(`Measurement ${measurement.id} has no current definition`);
        return measurementFrom(
          measurement,
          presence.get(measurement.id) ?? NO_READINGS,
          definition.id,
        );
      });
      return {
        items: [
          ...described.filter(({ origin }) => origin === MeasurementOrigin.Standard),
          ...DERIVED_MEASUREMENTS.map((entry) =>
            describeDerivedMeasurement(
              entry,
              entry.inputs.every((input) => presence.get(input)?.hasReadings === true),
            ),
          ),
          ...described.filter(({ origin }) => origin === MeasurementOrigin.Custom),
        ],
      };
    },
  });
}
