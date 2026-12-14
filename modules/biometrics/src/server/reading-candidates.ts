import {
  CapabilityError,
  convertQuantity,
  dimensionOf,
  ErrorCode,
  isUnit,
  type Quantity,
} from "@wellkin/core";
import type { Limits } from "../catalogue.ts";
import type { DefinitionRow } from "./definitions.ts";
import {
  type RecordingCandidate,
  recordingViolations,
  valueViolation,
  type Violation,
} from "./rules.ts";

// How a recording's new readings are checked against their measures' current definitions.

export interface ReadingInput {
  id: string;
  measure: string;
  value: Quantity;
}

/** A new reading's row, as checked: its value in the definition's canonical unit. */
export interface CheckedReading {
  id: string;
  measureId: string;
  definitionId: string;
  value: number;
  enteredValue: number;
  enteredUnit: string;
}

interface CheckContext {
  /** What each measure's values are checked against, by measure id. */
  byId: ReadonlyMap<string, { limits: Limits }>;
  /** Each measure's current definition, by measure id. */
  definitions: ReadonlyMap<string, DefinitionRow>;
  recording: RecordingCandidate;
  now: Date;
}

/**
 * The rows `readings` are stored as, each under its measure's current definition. Fails with
 * invalid_input for a unit outside a definition's dimension, then with rule_violation naming every
 * field (the recording's and each reading's) that breaks a rule.
 */
export function checkReadings(
  readings: readonly ReadingInput[],
  { byId, definitions, recording, now }: CheckContext,
): CheckedReading[] {
  const located = readings.map((input) => {
    const entry = byId.get(input.measure);
    const definition = definitions.get(input.measure);
    if (!entry || !definition?.canonicalUnit || !isUnit(definition.canonicalUnit)) {
      throw new Error(`Measure ${input.measure} passed validation but has no quantity definition`);
    }
    return { input, entry, canonicalUnit: definition.canonicalUnit, definitionId: definition.id };
  });

  const issues = located.flatMap(({ input, canonicalUnit }, index) =>
    dimensionOf(input.value.unit) === dimensionOf(canonicalUnit)
      ? []
      : [
          {
            code: "custom",
            path: ["readings", index, "value", "unit"],
            message: `Not a unit of ${dimensionOf(canonicalUnit)}`,
          },
        ],
  );
  if (issues.length > 0) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", { issues });
  }

  const checked = located.map(({ input, entry, canonicalUnit, definitionId }) => ({
    row: {
      id: input.id,
      measureId: input.measure,
      definitionId,
      value: convertQuantity(input.value, canonicalUnit).value,
      enteredValue: input.value.value,
      enteredUnit: input.value.unit,
    },
    limits: entry.limits,
  }));
  const violations: Violation[] = [
    ...recordingViolations(recording, now),
    ...checked.flatMap(({ row, limits }, index) => {
      const rule = valueViolation(row.value, limits);
      return rule ? [{ field: `readings.${index}.value`, rule }] : [];
    }),
  ];
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The recording breaks a rule", {
      violations,
    });
  }
  return checked.map(({ row }) => row);
}
