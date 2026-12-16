import { type Quantity, convertQuantity } from "../../units/convert.ts";
import type { ValueUnit } from "../../units/scale.ts";
import { plainDateIn } from "../../time/zoned.ts";

/** A raw observed point as a metric-values capability returns it: canonical unit. */
export interface ChartPoint {
  takenAt: string;
  value: Quantity;
}

/** How a chart shows values: the user's unit, its display step and the measurement's minimum span. */
export interface ChartScale {
  unit: ValueUnit;
  step: number;
  /** The smallest y-axis span, a difference (no zero point); any unit of the same dimension. */
  minSpan: Quantity;
  /** A bounded scale's: the y-axis is fixed to them instead of fitted to the values. */
  bounds?: ChartBounds | undefined;
}

/** A bounded scale's ends, each with the label that says what it means ("None"), if any. */
export interface ChartBounds {
  min: number;
  max: number;
  lowLabel?: string | undefined;
  highLabel?: string | undefined;
}

/** A point ready to plot: epoch milliseconds and the value in the unit shown. */
export interface PlotPoint {
  time: number;
  value: number;
  takenAt: string;
  /** More than one reading on the point's day (user's timezone): the tooltip shows the time. */
  sharesDay: boolean;
}

/** Points oldest first, in the unit shown, each knowing whether its day has other readings. */
export function plotPoints(
  points: readonly ChartPoint[],
  unit: ValueUnit,
  timeZone: string,
): PlotPoint[] {
  const days = points.map(({ takenAt }) => plainDateIn(new Date(takenAt), timeZone));
  const perDay = new Map<string, number>();
  for (const day of days) perDay.set(day, (perDay.get(day) ?? 0) + 1);
  return points
    .map((point, index) => ({
      time: Date.parse(point.takenAt),
      value: convertQuantity(point.value, unit).value,
      takenAt: point.takenAt,
      sharesDay: (perDay.get(days[index] ?? "") ?? 0) > 1,
    }))
    .toSorted((a, b) => a.time - b.time);
}

/** What the text alternative states: the first, lowest, highest and latest points. */
export function seriesFacts(points: readonly PlotPoint[]) {
  const [first] = points;
  const latest = points.at(-1);
  if (!first || !latest) return null;
  // Ties go to the earliest point, so the stated date is when the value was first seen.
  const lowest = points.reduce((low, point) => (point.value < low.value ? point : low));
  const highest = points.reduce((high, point) => (point.value > high.value ? point : high));
  return { count: points.length, first, lowest, highest, latest };
}
