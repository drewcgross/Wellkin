import type { Measurement } from "./display.ts";

/** About a screenful of cards: Overview stays calm, and View all leads to every measurement. */
export const MEASUREMENT_CARD_LIMIT = 6;

// Fewer points than this in the sparkline's window draw a dot or a bare segment, which says
// nothing about a trend.
const TREND_MIN_POINTS = 3;

/**
 * The measurements Overview shows a card for, newest first, at most `MEASUREMENT_CARD_LIMIT`. Only a
 * measurement the user has recorded gets one, and only once `latestAt` knows when its latest reading
 * (or, for a derived measurement, its value) was taken: absent while loading or after a failed read,
 * null for a derived measurement that is unavailable. Ties keep the catalogue's order.
 */
export function measurementCards<M extends Pick<Measurement, "id" | "hasReadings">>(
  measurements: readonly M[],
  latestAt: ReadonlyMap<string, string | null>,
): M[] {
  return measurements
    .flatMap((measurement) => {
      const at = latestAt.get(measurement.id);
      return measurement.hasReadings && at ? [{ measurement, at: Date.parse(at) }] : [];
    })
    .toSorted((a, b) => b.at - a.at)
    .slice(0, MEASUREMENT_CARD_LIMIT)
    .map(({ measurement }) => measurement);
}

/** How a measurement's card presents it. */
export type CardPresentation = "derived" | "scale" | "trend" | "latest";

/**
 * Chosen from the measurement itself: a derived measurement with its inputs, a scale on its bounded bar,
 * and a quantity with a sparkline once `points` (its readings in the sparkline's window) show a
 * trend, or its latest value alone before then.
 */
export function cardPresentation(
  measurement: Pick<Measurement, "recordable" | "scale">,
  points: number,
): CardPresentation {
  if (!measurement.recordable) return "derived";
  if (measurement.scale) return "scale";
  return points >= TREND_MIN_POINTS ? "trend" : "latest";
}
