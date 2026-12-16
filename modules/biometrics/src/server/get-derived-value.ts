import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import {
  DERIVED_MEASUREMENTS,
  derivedInputsAt,
  derivedMeasurementOf,
  derivedValueAt,
} from "../derived.ts";
import { latestInputs } from "./derived-inputs.ts";

const instant = z.string().meta({ description: "ISO UTC instant." });

/** `modules.biometrics.getDerivedValue`: a derived measurement's value now or at a time. */
export const getDerivedValue = defineCapability({
  id: "modules.biometrics.getDerivedValue",
  kind: "query",
  description:
    "Calculate one of the user's derived measurements (`bmi`, `waist-to-height`, `waist-to-hip`) from each of its inputs' latest reading, or latest at or before `at`, however old. Returns the value in the measurement's canonical unit, never rounded, with each input reading's value (in the input's canonical unit) and when it was taken; the value is calculated on demand and never stored. While an input has no reading the value is null (unavailable, never zero) and that input's value and time are null. There is no health classification. Its values over time are the metric `modules.biometrics.<measurement>`.",
  input: z.strictObject({
    measurement: z
      .enum(DERIVED_MEASUREMENTS.map(({ id }) => id))
      .meta({ description: "The derived measurement id, e.g. `bmi`." }),
    at: z.iso
      .datetime()
      .optional()
      .meta({ description: "ISO UTC instant to calculate the value at; omit for the latest." }),
  }),
  output: z.object({
    measurement: z.string(),
    value: z
      .object({ value: z.number(), unit: z.string() })
      .nullable()
      .meta({ description: "Null while an input has no reading." }),
    takenAt: instant.nullable().meta({
      description: "When the value came to be: its newest input reading's collection time.",
    }),
    inputs: z.array(
      z.object({
        measurement: z.string(),
        value: z.object({ value: z.number(), unit: z.string() }).nullable().meta({
          description:
            "The input reading's value in the input's canonical unit, never rounded; null if it has none.",
        }),
        takenAt: instant
          .nullable()
          .meta({ description: "The input reading's collection time; null if it has none." }),
      }),
    ),
  }),
  async handler(ctx, { measurement: id, at }) {
    const measurement = derivedMeasurementOf(id);
    if (!measurement)
      throw new Error(`Derived measurement ${id} passed validation but is not defined`);
    const byInput = await latestInputs(
      ctx,
      measurement,
      at === undefined ? undefined : new Date(at),
    );
    const value = derivedValueAt(measurement, byInput);
    return {
      measurement: id,
      value: value ? { value: value.value, unit: measurement.canonicalUnit } : null,
      takenAt: value?.takenAt.toISOString() ?? null,
      inputs: derivedInputsAt(measurement, byInput).map((input) => ({
        ...input,
        takenAt: input.takenAt?.toISOString() ?? null,
      })),
    };
  },
});
