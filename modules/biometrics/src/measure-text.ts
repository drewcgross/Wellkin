// The rules a custom measure's name and description keep (spec #51 "Custom measures"), shared by
// the capabilities that enforce them and the form that checks them before a round trip. Lengths
// are in characters (code points), not UTF-16 units.

export const MEASURE_NAME_MAX_LENGTH = 80;
export const MEASURE_DESCRIPTION_MAX_LENGTH = 500;

export const MeasureRule = { Required: "required", TooLong: "too_long" } as const;
export type MeasureRule = (typeof MeasureRule)[keyof typeof MeasureRule];

export interface MeasureText {
  name: string;
  description: string;
}

/** Trimmed, as stored. An empty description is kept as empty: the measure has none. */
export const normalizeMeasureText = ({ name, description }: MeasureText): MeasureText => ({
  name: name.trim(),
  description: description.trim(),
});

const length = (text: string) => Array.from(text).length;

/** The rule `name` breaks once trimmed, if any. */
export function nameViolation(name: string): MeasureRule | undefined {
  const trimmed = name.trim();
  if (trimmed === "") return MeasureRule.Required;
  return length(trimmed) > MEASURE_NAME_MAX_LENGTH ? MeasureRule.TooLong : undefined;
}

/** The rule `description` breaks once trimmed, if any. */
export function descriptionViolation(description: string): MeasureRule | undefined {
  return length(description.trim()) > MEASURE_DESCRIPTION_MAX_LENGTH
    ? MeasureRule.TooLong
    : undefined;
}

/** Every rule `text` breaks, by field, in field order; empty when it may be stored. */
export function measureTextViolations(text: {
  name?: string | undefined;
  description?: string | undefined;
}): { field: keyof MeasureText; rule: MeasureRule }[] {
  const name = text.name === undefined ? undefined : nameViolation(text.name);
  const description =
    text.description === undefined ? undefined : descriptionViolation(text.description);
  return [
    ...(name ? [{ field: "name" as const, rule: name }] : []),
    ...(description ? [{ field: "description" as const, rule: description }] : []),
  ];
}
