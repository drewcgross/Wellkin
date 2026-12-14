import type { Measure } from "./display.ts";

/** About a screenful of cards: Overview stays calm, and View all leads to every measure. */
export const MEASURE_CARD_LIMIT = 6;

// Fewer points than this in the sparkline's window draw a dot or a bare segment, which says
// nothing about a trend.
const TREND_MIN_POINTS = 3;

/**
 * The measures Overview shows a card for, newest first, at most `MEASURE_CARD_LIMIT`. Only a
 * measure the user has recorded gets one, and only once `latestAt` knows when its latest reading
 * (or, for a derived measure, its value) was taken: absent while loading or after a failed read,
 * null for a derived measure that is unavailable. Ties keep the catalogue's order.
 */
export function measureCards<M extends Pick<Measure, "id" | "hasReadings">>(
  measures: readonly M[],
  latestAt: ReadonlyMap<string, string | null>,
): M[] {
  return measures
    .flatMap((measure) => {
      const at = latestAt.get(measure.id);
      return measure.hasReadings && at ? [{ measure, at: Date.parse(at) }] : [];
    })
    .toSorted((a, b) => b.at - a.at)
    .slice(0, MEASURE_CARD_LIMIT)
    .map(({ measure }) => measure);
}

/** How a measure's card presents it. */
export type CardPresentation = "derived" | "scale" | "trend" | "latest";

/**
 * Chosen from the measure itself: a derived measure with its inputs, a scale on its bounded bar,
 * and a quantity with a sparkline once `points` (its readings in the sparkline's window) show a
 * trend, or its latest value alone before then.
 */
export function cardPresentation(
  measure: Pick<Measure, "recordable" | "scale">,
  points: number,
): CardPresentation {
  if (!measure.recordable) return "derived";
  if (measure.scale) return "scale";
  return points >= TREND_MIN_POINTS ? "trend" : "latest";
}
