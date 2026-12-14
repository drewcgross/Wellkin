/** The most values a row of choices holds: a 0 to 10 rating, before the row gets too wide to tap. */
const MOST_CHOICES = 11;

/**
 * The values a scale is rated by choosing from a row, low end first; `null` when it has more than
 * 11 steps and its value is typed as a number instead.
 */
export function scaleChoices(scale: { min: number; max: number }): number[] | null {
  const steps = scale.max - scale.min + 1;
  if (steps > MOST_CHOICES) return null;
  return Array.from({ length: steps }, (_, step) => scale.min + step);
}
