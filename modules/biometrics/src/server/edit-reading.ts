import {
  CapabilityError,
  convertQuantity,
  dimensionOf,
  ErrorCode,
  normalizeNote,
} from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { readingFrom, readingOutput, type ReadingRow } from "./reading.ts";
import {
  assertVersion,
  expectedVersion,
  findOwnReading,
  type ReadingChanges,
  readingId,
  writeNextVersion,
} from "./reading-store.ts";
import { readingViolations, type Violation } from "./rules.ts";

const input = z.strictObject({
  id: readingId,
  value: z
    .strictObject({ value: z.number(), unit: z.string() })
    .optional()
    .meta({ description: "In any unit of the measure's dimension; stored converted." }),
  takenAt: z.iso
    .datetime()
    .optional()
    .meta({ description: "ISO UTC instant the reading was taken at." }),
  note: z
    .string()
    .nullable()
    .optional()
    .meta({ description: "Up to 500 characters; trimmed. Null or empty clears it." }),
  expectedVersion,
});

/** `modules.biometrics.editReading`, over the catalogue as configured for this deployment. */
export function editReading(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((definition) => [definition.id, definition]));

  return defineCapability({
    id: "modules.biometrics.editReading",
    kind: "command",
    description:
      "Change one of the user's readings: any of its value (in any unit of the measure's dimension), the instant it was taken and its note. Fields left out keep their value; the measure cannot change. Fails with conflict if expectedVersion is not the reading's current version, with not_found if there is no such reading, and with rule_violation, naming each field, for a changed value outside the measure's plausible range, a time more than 5 minutes in the future or a note longer than 500 characters. Limits are checked only when the value changes, so the note and time of a reading outside limits set later can still be edited.",
    input,
    output: readingOutput,
    async handler(ctx, { id, value, takenAt, note, expectedVersion: expected }) {
      const { row, definition } = await findOwnReading(ctx, id, byId);
      assertVersion(row, expected);
      if (value && dimensionOf(value.unit) !== definition.dimension) {
        throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
          issues: [
            {
              code: "custom",
              path: ["value", "unit"],
              message: `Not a unit of ${definition.dimension}`,
            },
          ],
        });
      }

      const canonical = value && convertQuantity(value, definition.canonicalUnit).value;
      const changes: ReadingChanges = {};
      // Re-entering the stored value (even in another unit) is no change: provenance is kept.
      if (value && canonical !== undefined && canonical !== row.value) {
        changes.value = canonical;
        changes.enteredValue = value.value;
        changes.enteredUnit = value.unit;
      }
      if (takenAt !== undefined) changes.takenAt = new Date(takenAt);
      if (note !== undefined) changes.note = normalizeNote(note);

      const violations = changedFieldViolations(row, changes, definition, ctx.clock.now());
      if (violations.length > 0) {
        throw new CapabilityError(ErrorCode.RuleViolation, "The reading breaks a rule", {
          violations,
        });
      }
      const edited = await writeNextVersion(ctx, row, changes);
      return readingFrom(edited, definition.canonicalUnit);
    },
  });
}

/**
 * The rules broken by the fields an edit changes. A field left as it was is not re-checked, so a
 * reading stored before its limits narrowed keeps its value through note and time edits.
 */
function changedFieldViolations(
  row: ReadingRow,
  changes: ReadingChanges,
  definition: ConfiguredMeasure,
  now: Date,
): Violation[] {
  const candidate = {
    value: changes.value ?? row.value,
    takenAt: changes.takenAt ?? row.takenAt,
    note: changes.note === undefined ? row.note : changes.note,
  };
  const changedFields = new Set(Object.keys(changes));
  return readingViolations(candidate, definition.limits, now).filter(({ field }) =>
    changedFields.has(field),
  );
}
