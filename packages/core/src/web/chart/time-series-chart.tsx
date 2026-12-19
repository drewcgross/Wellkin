import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { scaleAxis, timeDomain, valueAxis } from "../../chart/axis.ts";
import {
  type DateTimeDisplay,
  formatDateAsOf,
  formatShortDate,
  formatTime,
} from "../../time/date-time-format.ts";
import { type Quantity, convertDifference, convertQuantity } from "../../units/convert.ts";
import { formatQuantity, quantityParts, unitSymbol } from "../../units/format.ts";
import { useClock } from "../clock/clock.tsx";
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
  /** The user's calendar, clock and formats. */
  prefs: DateTimeDisplay;
  /** A goal value drawn as a dashed, labelled line, always inside the y-domain. */
  goal?: ChartGoal;
  /** A labelled vertical line at an instant, e.g. when a goal started. */
  marker?: { at: Date; label: string };
}

/** A goal value to show against the series: any unit of its dimension, and how to name it. */
export interface ChartGoal {
  value: Quantity;
  label: string;
}

/**
 * Core's time-series chart: raw points on a time-proportional x-axis joined by one continuous
 * line over a soft fill, the latest point solid and the rest open, a y-axis that is never zero-based (a bounded scale's is fixed to its bounds, each end
 * labelled with what it means), and a tooltip. The SVG is hidden from assistive
 * technology: `ChartSummary` is its text alternative and points are not focusable.
 */
export function TimeSeriesChart({
  points,
  scale,
  from,
  to,
  prefs,
  goal,
  marker,
}: TimeSeriesChartProps) {
  const data = plotPoints(points, scale.unit, prefs.timeZone);
  const goalValue = goal && convertQuantity(goal.value, scale.unit).value;
  const y = scale.bounds
    ? scaleAxis(scale.bounds.min, scale.bounds.max)
    : valueAxis(
        [...data.map(({ value }) => value), ...(goalValue === undefined ? [] : [goalValue])],
        { minSpan: convertDifference(scale.minSpan, scale.unit).value },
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
  // The ticks are bare numbers; the unit heads their column, once.
  const tick = (value: number) => quantityParts({ value, unit: scale.unit }, scale.step).number;
  const unit = unitSymbol(scale.unit);
  const dotted = data.length <= MAX_DOTTED_POINTS;

  return (
    <div aria-hidden="true" className="text-text-muted flex w-full flex-col text-xs">
      {/* Over the y-axis ticks, right-aligned to them as they end. A scale has no unit. */}
      {unit !== "" && <span className="w-16 text-right">{unit}</span>}
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 16 }}>
            <CartesianGrid stroke="var(--wk-chart-grid)" vertical={false} />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={x}
              ticks={xTicks}
              tickFormatter={(time: number) => formatShortDate(new Date(time), prefs)}
              tickLine={false}
              stroke="var(--wk-border-strong)"
              tick={{ fill: "var(--wk-text-muted)" }}
            />
            <YAxis
              dataKey="value"
              type="number"
              domain={y.domain}
              ticks={y.ticks}
              allowDataOverflow
              tickFormatter={tick}
              width={72}
              axisLine={false}
              tickLine={false}
              stroke="var(--wk-border-strong)"
              tick={{ fill: "var(--wk-text-muted)" }}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: "var(--wk-border-strong)" }}
              content={<PointTooltip points={data} scale={scale} prefs={prefs} />}
            />
            {goalValue !== undefined && goal && (
              <ReferenceLine
                className="wk-chart-goal"
                y={goalValue}
                stroke="var(--wk-chart-goal)"
                strokeWidth={2}
                strokeDasharray="6 4"
                label={{
                  value: goal.label,
                  // On the side of the line toward the middle of the plot, never against an axis:
                  // above a line in the lower half, below one in the upper half.
                  position:
                    goalValue < (y.domain[0] + y.domain[1]) / 2
                      ? "insideBottomRight"
                      : "insideTopRight",
                  fill: "var(--wk-chart-goal)",
                  fontSize: 12,
                  // A halo in the card's colour keeps it readable over the series and the gridlines.
                  stroke: "var(--wk-surface)",
                  strokeWidth: 4,
                  paintOrder: "stroke",
                }}
              />
            )}
            {scale.bounds?.highLabel && (
              <ReferenceLine
                className="wk-chart-scale-end"
                y={scale.bounds.max}
                stroke="none"
                label={{
                  value: scale.bounds.highLabel,
                  position: "insideBottomLeft",
                  fill: "var(--wk-text-muted)",
                  fontSize: 12,
                }}
              />
            )}
            {scale.bounds?.lowLabel && (
              <ReferenceLine
                className="wk-chart-scale-end"
                y={scale.bounds.min}
                stroke="none"
                label={{
                  value: scale.bounds.lowLabel,
                  position: "insideTopLeft",
                  fill: "var(--wk-text-muted)",
                  fontSize: 12,
                }}
              />
            )}
            {marker && (
              <ReferenceLine
                className="wk-chart-marker"
                x={marker.at.getTime()}
                stroke="var(--wk-border-strong)"
                label={{
                  value: marker.label,
                  position: "insideTopLeft",
                  fill: "var(--wk-text-muted)",
                  fontSize: 12,
                }}
              />
            )}
            {/* The fill runs down to the foot of the y-axis, which is never zero. */}
            <Area
              dataKey="value"
              type="linear"
              stroke="none"
              fill="var(--wk-accent-surface)"
              fillOpacity={1}
              activeDot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="value"
              type="linear"
              stroke="var(--wk-chart-series)"
              strokeWidth={2}
              dot={dotted ? <SeriesDot latest={data.length - 1} /> : false}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface SeriesDotProps {
  /** The latest point's index: its dot is solid, the rest open. */
  latest: number;
  /** Set by Recharts for each point. */
  cx?: number;
  cy?: number;
  index?: number;
}

/** A point's dot: open, but solid for the latest point, so the line ends on the newest reading. */
function SeriesDot({ latest, cx, cy, index }: SeriesDotProps) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3.5}
      strokeWidth={2}
      stroke="var(--wk-chart-series)"
      fill={index === latest ? "var(--wk-chart-series)" : "var(--wk-surface)"}
    />
  );
}

interface PointTooltipProps {
  points: readonly PlotPoint[];
  scale: ChartScale;
  prefs: DateTimeDisplay;
  /** Set by Recharts while a point is hovered: whether one is, and its x value (the time). */
  active?: boolean;
  label?: unknown;
}

/** Value and date; the time only when the day has more than one reading. No note. */
function PointTooltip({ points, scale, prefs, active, label }: PointTooltipProps) {
  const now = useClock().now();
  const point = active ? points.find(({ time }) => time === label) : undefined;
  if (!point) return null;
  const value = formatQuantity({ value: point.value, unit: scale.unit }, scale.step);
  const takenAt = new Date(point.takenAt);
  return (
    <div className="border-border-strong bg-surface text-text rounded-md border px-3 py-2 text-sm">
      <p className="font-bold tabular-nums">{value}</p>
      <p>
        {formatDateAsOf(takenAt, prefs, now)}
        {point.sharesDay && (
          <>
            {", "}
            {formatTime(takenAt, prefs)}
          </>
        )}
      </p>
    </div>
  );
}
