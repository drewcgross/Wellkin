import { timeDomain, valueAxis } from "../../chart/axis.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { convertDifference, convertQuantity } from "../../units/convert.ts";
import { useText } from "../text/text.tsx";
import type { ChartPoint, ChartScale } from "./series.ts";

type CoreText = DescriptorOf<CoreCatalogue>;

const WIDTH = 120;
const HEIGHT = 32;
/** A filling sparkline's height: taller, as it is wider, so a change reads at the same slope. */
const FILL_HEIGHT = 40;
/** Keeps the line's stroke and the lone dot inside the box. */
const INSET = 3;
/** A filling sparkline's dot on its latest point, in screen pixels. */
const LATEST_DOT = 6;

export interface SparklineProps {
  /** Raw observed points in the window, any order. */
  points: readonly ChartPoint[];
  /** Only the unit and minimum span apply: a sparkline has no axes or labels. */
  scale: ChartScale;
  /** The window, from `sparklineWindow`: fixed at 90 days. */
  from: Date;
  to: Date;
  /**
   * Stretch across the container's width, rather than its fixed small box, with a dot on the latest
   * point. Where there is room, as on a card, the wider line shows a trend's shape.
   */
  fill?: boolean;
}

/**
 * Core's sparkline: a small trend line over a fixed 90 days, the last 3 months, with the same
 * time-proportional x and never-zero-based y as the full chart. No points shows "Not recorded yet";
 * one point is a single dot. `fill` stretches it across its container. The SVG is hidden from
 * assistive technology: the row it sits in states the latest value. Every sparkline covers the same period, which `SparklinePeriod` states
 * once beside them, so no card carries it.
 */
export function Sparkline({ points, scale, from, to, fill = false }: SparklineProps) {
  const text = useText();
  if (points.length === 0) {
    return (
      <span className="text-text-muted text-sm">
        {text({ key: "core.chart.notRecordedYet" } satisfies CoreText)}
      </span>
    );
  }
  const data = points
    .map((point) => ({
      time: Date.parse(point.takenAt),
      value: convertQuantity(point.value, scale.unit).value,
    }))
    .toSorted((a, b) => a.time - b.time);
  const [xLow, xHigh] = timeDomain(
    data.map(({ time }) => time),
    from.getTime(),
    to.getTime(),
  );
  const [yLow, yHigh] = valueAxis(
    data.map(({ value }) => value),
    { minSpan: convertDifference(scale.minSpan, scale.unit).value },
  ).domain;
  const height = fill ? FILL_HEIGHT : HEIGHT;
  const x = (time: number) => INSET + ((time - xLow) / (xHigh - xLow)) * (WIDTH - 2 * INSET);
  const y = (value: number) =>
    height - INSET - ((value - yLow) / (yHigh - yLow)) * (height - 2 * INSET);
  const [only] = data;
  const latest = data.at(-1);
  const line =
    data.length > 1 ? (
      <polyline
        points={data.map(({ time, value }) => `${x(time)},${y(value)}`).join(" ")}
        fill="none"
        stroke="var(--wk-chart-series)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    ) : null;

  // Filling, it is stretched to the container, so the box's x scales and its y doesn't: strokes keep
  // their width, and the latest dot, a zero-length line with round caps, stays round.
  return fill ? (
    <svg
      aria-hidden="true"
      width="100%"
      height={FILL_HEIGHT}
      viewBox={`0 0 ${WIDTH} ${FILL_HEIGHT}`}
      preserveAspectRatio="none"
      className="block min-w-0"
    >
      {line}
      {latest ? (
        <line
          data-latest
          x1={x(latest.time)}
          y1={y(latest.value)}
          x2={x(latest.time)}
          y2={y(latest.value)}
          stroke="var(--wk-chart-series)"
          strokeWidth={LATEST_DOT}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="shrink-0"
    >
      {line}
      {data.length === 1 && only ? (
        <circle cx={x(only.time)} cy={y(only.value)} r={INSET} fill="var(--wk-chart-series)" />
      ) : null}
    </svg>
  );
}

/**
 * The period every sparkline covers, said once where they appear: under the heading, above the
 * cards or rows that carry them. Muted, as it explains the trends rather than adding a fact.
 */
export function SparklinePeriod() {
  const text = useText();
  return (
    <p className="text-text-muted text-sm">
      {text({ key: "core.chart.sparklinePeriod" } satisfies CoreText)}
    </p>
  );
}
