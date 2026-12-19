import type { Measurement } from "./display.ts";

/** About a screenful of cards: Overview stays calm, and View all leads to every measurement. */
export const MEASUREMENT_CARD_LIMIT = 6;

// Fewer points than this in the sparkline's window draw a dot or a bare segment, which says
// nothing about a trend.
const TREND_MIN_POINTS = 3;

/** What a card shows: the latest value, or why there is none. */
export type CardState = "value" | "notRecorded" | "unavailable";

export interface OverviewCard<M> {
  measurement: M;
  state: CardState;
}

/**
 * The cards Overview shows, at most `MEASUREMENT_CARD_LIMIT`, from the source the user chose. `total`
 * is how many the source holds, so a group that holds more can say it shows only its first few.
 *
 * - Recently recorded (`members` null): the measurements with the newest readings, newest first; ties
 *   keep the catalogue's order. Only those with a value.
 * - A tracking group (`members`, its measurement ids in order): each of its measurements in the group's
 *   order, even without a value: never topped up with others. One never recorded says so; a derived
 *   one that can't be calculated is unavailable.
 *
 * `latestAt` holds when each measurement's latest reading (or derived value) was taken: absent while
 * loading or after a failed read, which leaves its card out; null for a derived measurement that is
 * unavailable.
 */
export function measurementCards<M extends Pick<Measurement, "id" | "hasReadings" | "recordable">>(
  measurements: readonly M[],
  latestAt: ReadonlyMap<string, string | null>,
  members: readonly string[] | null,
): { cards: OverviewCard<M>[]; total: number } {
  if (members === null) {
    const cards = newest(measurements, latestAt);
    return { cards: cards.slice(0, MEASUREMENT_CARD_LIMIT), total: cards.length };
  }
  const chosen = members.flatMap((id) => measurements.filter((candidate) => candidate.id === id));
  // Capped before leaving out what couldn't be read, so no later member takes its slot.
  const cards = chosen.slice(0, MEASUREMENT_CARD_LIMIT).flatMap((measurement) => {
    const state = stateOf(measurement, latestAt);
    return state ? [{ measurement, state }] : [];
  });
  return { cards, total: chosen.length };
}

function newest<M extends Pick<Measurement, "id" | "hasReadings">>(
  measurements: readonly M[],
  latestAt: ReadonlyMap<string, string | null>,
): OverviewCard<M>[] {
  return measurements
    .flatMap((measurement) => {
      const at = latestAt.get(measurement.id);
      return measurement.hasReadings && at ? [{ measurement, at: Date.parse(at) }] : [];
    })
    .toSorted((a, b) => b.at - a.at)
    .map(({ measurement }) => ({ measurement, state: "value" as const }));
}

/** A chosen measurement's card state; undefined when its latest hasn't been read. */
function stateOf(
  measurement: Pick<Measurement, "id" | "hasReadings" | "recordable">,
  latestAt: ReadonlyMap<string, string | null>,
): CardState | undefined {
  if (!measurement.hasReadings) return measurement.recordable ? "notRecorded" : "unavailable";
  const at = latestAt.get(measurement.id);
  if (at === undefined) return undefined;
  return at === null ? "unavailable" : "value";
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
