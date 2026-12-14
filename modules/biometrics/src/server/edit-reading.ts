import { CapabilityError, convertQuantity, dimensionOf, ErrorCode, isUnit } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { readingFrom, readingOutput } from "./reading.ts";
import {
  assertVersion,
  expectedVersion,
  findOwnReading,
  readingId,
  writeNextVersion,
} from "./reading-store.ts";
import { valueViolation } from "./rules.ts";

const input = z.strictObject({
  id: readingId,
  value: z
    .strictObject({ value: z.number(), unit: z.string() })
    .meta({ description: "In any unit of the measure's dimension; stored converted." }),
  expectedVersion,
});

/** `modules.biometrics.editReading`, over the catalogue as configured for this deployment. */
export function editReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));

  return defineCapability({
    id: "modules.biometrics.editReading",
    kind: "command",
    description:
      "Correct the value of one of the user's readings, in any unit of its definition's dimension. Its time and note are its recording's: correct those with editRecording. The measure and definition never change. Fails with conflict if expectedVersion is not the reading's current version, with not_found if there is no such reading, and with rule_violation on `value` for a value outside the measure's plausible range. Re-entering the stored value, even in another unit, changes nothing.",
    input,
    output: readingOutput,
    async handler(ctx, { id, value, expectedVersion: expected }) {
      const found = await findOwnReading(ctx, id, byId);
      const { reading: row, definition, measure } = found;
      assertVersion(row, expected);
      const canonicalUnit = definition.canonicalUnit;
      if (canonicalUnit === null || !isUnit(canonicalUnit)) {
        throw new Error(`Reading ${id} has a definition without a canonical unit`);
      }
      if (dimensionOf(value.unit) !== dimensionOf(canonicalUnit)) {
        throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
          issues: [
            {
              code: "custom",
              path: ["value", "unit"],
              message: `Not a unit of ${dimensionOf(canonicalUnit)}`,
            },
          ],
        });
      }
      const canonical = convertQuantity(value, canonicalUnit).value;
      // Re-entering the stored value (even in another unit) is no change: provenance is kept,
      // and limits set since it was stored are not re-checked.
      const unchanged = canonical === row.value;
      const rule = unchanged ? undefined : valueViolation(canonical, measure.limits);
      if (rule) {
        throw new CapabilityError(ErrorCode.RuleViolation, "The reading breaks a rule", {
          violations: [{ field: "value", rule }],
        });
      }
      const edited = await writeNextVersion(
        ctx,
        row,
        unchanged ? {} : { value: canonical, enteredValue: value.value, enteredUnit: value.unit },
      );
      return readingFrom({ ...found, reading: edited });
    },
  });
}
