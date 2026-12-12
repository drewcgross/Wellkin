// Axis maths for time-series charts (spec #21 "Charting"): pure, so it is unit-tested apart
// from rendering.

/** The share of the data's spread added above and below it. */
const PADDING = 0.1;
/** About this many tick intervals fit the value axis. */
const TICK_INTERVALS = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface ValueAxis {
  domain: [number, number];
  ticks: number[];
}

/**
 * The y-axis for `values` (already in the unit shown): auto and never zero-based. The data's
 * min and max are padded by about 10%; a spread narrower than `minSpan` is widened to it,
 * centred on the data, so a lone value sits in the middle. Ticks are round numbers inside the
 * domain. Callers include a goal value, when one is shown, in `values`.
 */
export function valueAxis(values: readonly number[], options: { minSpan: number }): ValueAxis {
  if (values.length === 0) throw new Error("No values to scale");
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = (max - min) * PADDING;
  let low = min - padding;
  let high = max + padding;
  if (high - low < options.minSpan) {
    const centre = (min + max) / 2;
    low = centre - options.minSpan / 2;
    high = centre + options.minSpan / 2;
  }
  return { domain: [low, high], ticks: niceTicks(low, high) };
}

function niceTicks(low: number, high: number): number[] {
  const step = niceStep((high - low) / TICK_INTERVALS);
  const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  const ticks: number[] = [];
  for (let index = Math.ceil(low / step); index * step <= high; index += 1) {
    ticks.push(Number((index * step).toFixed(decimals)));
  }
  return ticks;
}

/** The smallest of 1, 2, 2.5 and 5 times a power of ten that is at least `raw`. */
function niceStep(raw: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const multiple = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= raw) ?? 10;
  return multiple * magnitude;
}

/**
 * The x-axis span, in epoch milliseconds, for readings taken at `times`: time-proportional, from
 * the range's start (or the first reading, for All) to `to`. A span with no width gets a day
 * either side so a lone reading still has somewhere to sit.
 */
export function timeDomain(
  times: readonly number[],
  from: number | null,
  to: number,
): [number, number] {
  const start = from ?? Math.min(...times, to);
  if (start >= to) return [to - DAY_MS, to + DAY_MS];
  return [start, to];
}
