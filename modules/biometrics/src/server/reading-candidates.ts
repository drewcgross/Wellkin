import { CapabilityError, ErrorCode, type Quantity } from "@wellkin/core";
import { type DefinitionRow, definitionRule, storedValue } from "./definitions.ts";
import {
  type RecordingCandidate,
  type ValueLimits,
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
  byId: ReadonlyMap<string, ValueLimits>;
  /** Each measure's current definition, by measure id. */
  definitions: ReadonlyMap<string, DefinitionRow>;
  recording: RecordingCandidate;
  now: Date;
}

/**
 * The rows `readings` are stored as, each under its measure's current definition. Fails with
 * invalid_input for a unit outside a definition's dimension (or not its scale's), then with
 * rule_violation naming every field (the recording's and each reading's) that breaks a rule.
 */
export function checkReadings(
  readings: readonly ReadingInput[],
  { byId, definitions, recording, now }: CheckContext,
): CheckedReading[] {
  const located = readings.map((input, index) => {
    const measureRule = byId.get(input.measure);
    const definition = definitions.get(input.measure);
    if (!measureRule || !definition) {
      throw new Error(`Measure ${input.measure} passed validation but has no current definition`);
    }
    return {
      input,
      definition,
      rule: definitionRule(definition, measureRule),
      stored: storedValue(definition, input.value, ["readings", index, "value"]),
    };
  });

  const issues = located.flatMap(({ stored }) => ("issue" in stored ? [stored.issue] : []));
  const valued = located.flatMap(({ stored, ...rest }) =>
    "value" in stored ? [{ ...rest, value: stored.value }] : [],
  );
  if (issues.length > 0) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", { issues });
  }

  const checked = valued.map(({ input, definition, rule, value }) => ({
    row: {
      id: input.id,
      measureId: input.measure,
      definitionId: definition.id,
      value,
      enteredValue: input.value.value,
      enteredUnit: input.value.unit,
    },
    rule,
  }));
  const violations: Violation[] = [
    ...recordingViolations(recording, now),
    ...checked.flatMap(({ row, rule }, index) => {
      const broken = valueViolation(row.value, rule);
      return broken ? [{ field: `readings.${index}.value`, rule: broken }] : [];
    }),
  ];
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The recording breaks a rule", {
      violations,
    });
  }
  return checked.map(({ row }) => row);
}
