// The rules a custom measurement's name and description keep, shared by the capabilities that enforce
// them and the form that checks them before a round trip. Lengths are in characters (code points),
// not UTF-16 units.

export const MEASUREMENT_NAME_MAX_LENGTH = 80;
export const MEASUREMENT_DESCRIPTION_MAX_LENGTH = 500;

export const MeasurementRule = { Required: "required", TooLong: "too_long" } as const;
export type MeasurementRule = (typeof MeasurementRule)[keyof typeof MeasurementRule];

export interface MeasurementText {
  name: string;
  description: string;
}

/** Trimmed, as stored. An empty description is kept as empty: the measurement has none. */
export const normalizeMeasurementText = ({
  name,
  description,
}: MeasurementText): MeasurementText => ({
  name: name.trim(),
  description: description.trim(),
});

const length = (text: string) => Array.from(text).length;

/** The rule `name` breaks once trimmed, if any. */
export function nameViolation(name: string): MeasurementRule | undefined {
  const trimmed = name.trim();
  if (trimmed === "") return MeasurementRule.Required;
  return length(trimmed) > MEASUREMENT_NAME_MAX_LENGTH ? MeasurementRule.TooLong : undefined;
}

/** The rule `description` breaks once trimmed, if any. */
export function descriptionViolation(description: string): MeasurementRule | undefined {
  return length(description.trim()) > MEASUREMENT_DESCRIPTION_MAX_LENGTH
    ? MeasurementRule.TooLong
    : undefined;
}

/** Every rule `text` breaks, by field, in field order; empty when it may be stored. */
export function measurementTextViolations(text: {
  name?: string | undefined;
  description?: string | undefined;
}): { field: keyof MeasurementText; rule: MeasurementRule }[] {
  const name = text.name === undefined ? undefined : nameViolation(text.name);
  const description =
    text.description === undefined ? undefined : descriptionViolation(text.description);
  return [
    ...(name ? [{ field: "name" as const, rule: name }] : []),
    ...(description ? [{ field: "description" as const, rule: description }] : []),
  ];
}
