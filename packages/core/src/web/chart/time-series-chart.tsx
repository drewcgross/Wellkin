import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { timeDomain, valueAxis } from "../../chart/axis.ts";
import { LOCALE } from "../../text/locale.ts";
import { formatDate } from "../../time/zoned.ts";
import { convertQuantity } from "../../units/convert.ts";
import { formatQuantity } from "../../units/format.ts";
import { type ChartPoint, type ChartScale, type PlotPoint, plotPoints } from "./series.ts";

/** Above this many visible points the line carries no dots (spec #21 "Charting"). */
const MAX_DOTTED_POINTS = 60;
const X_TICKS = 4;

export interface TimeSeriesChartProps {
  /** Raw observed points in the range, any order; at least one. */
  points: readonly ChartPoint[];
  scale: ChartScale;
  /** The range's start, or `null` for All (which starts at the first point). */
  from: Date | null;
  to: Date;
  timeZone: string;
}

/**
 * Core's time-series chart: raw points on a time-proportional x-axis joined by one continuous
 * line, a y-axis that is never zero-based, and a tooltip. The SVG is hidden from assistive
 * technology: `ChartSummary` is its text alternative and points are not focusable.
 */
export function TimeSeriesChart({ points, scale, from, to, timeZone }: TimeSeriesChartProps) {
  const data = plotPoints(points, scale.unit, timeZone);
  const y = valueAxis(
    data.map(({ value }) => value),
    { minSpan: convertQuantity(scale.minSpan, scale.unit).value },
  );
  const x = timeDomain(
    data.map(({ time }) => time),
    from?.getTime() ?? null,
    to.getTime(),
  );
  const xTicks = Array.from(
    { length: X_TICKS + 1 },
    (_, index) => x[0] + ((x[1] - x[0]) * index) / X_TICKS,
  );
  const format = (value: number) => formatQuantity({ value, unit: scale.unit }, scale.step);
  const shortDate = new Intl.DateTimeFormat(LOCALE, { timeZone, month: "short", day: "numeric" });
  const dotted = data.length <= MAX_DOTTED_POINTS;

  return (
    <div aria-hidden="true" className="text-text-muted h-64 w-full text-xs">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 16 }}>
          <CartesianGrid stroke="var(--wk-chart-grid)" vertical={false} />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={x}
            ticks={xTicks}
            tickFormatter={(time: number) => shortDate.format(time)}
            stroke="var(--wk-border-strong)"
            tick={{ fill: "var(--wk-text-muted)" }}
          />
          <YAxis
            dataKey="value"
            type="number"
            domain={y.domain}
            ticks={y.ticks}
            allowDataOverflow
            tickFormatter={format}
            width={72}
            stroke="var(--wk-border-strong)"
            tick={{ fill: "var(--wk-text-muted)" }}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: "var(--wk-border-strong)" }}
            content={<PointTooltip points={data} scale={scale} timeZone={timeZone} />}
          />
          <Line
            dataKey="value"
            type="linear"
            stroke="var(--wk-chart-series)"
            strokeWidth={2}
            dot={dotted ? { r: 3, fill: "var(--wk-chart-series)" } : false}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface PointTooltipProps {
  points: readonly PlotPoint[];
  scale: ChartScale;
  timeZone: string;
  /** Set by Recharts while a point is hovered: whether one is, and its x value (the time). */
  active?: boolean;
  label?: unknown;
}

/** Value and date; the time only when the day has more than one reading. No note. */
function PointTooltip({ points, scale, timeZone, active, label }: PointTooltipProps) {
  const point = active ? points.find(({ time }) => time === label) : undefined;
  if (!point) return null;
  const value = formatQuantity({ value: point.value, unit: scale.unit }, scale.step);
  const takenAt = new Date(point.takenAt);
  const time = new Intl.DateTimeFormat(LOCALE, { timeZone, timeStyle: "short" });
  return (
    <div className="border-border-strong bg-surface text-text rounded-md border px-3 py-2 text-sm">
      <p className="font-bold tabular-nums">{value}</p>
      <p>
        {formatDate(takenAt, timeZone)}
        {point.sharesDay && (
          <>
            {", "}
            {time.format(takenAt)}
          </>
        )}
      </p>
    </div>
  );
}
