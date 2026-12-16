import type { ChartRange } from "../../chart/range.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import { type DateDisplay, formatDateAsOf } from "../../time/date-time-format.ts";
import { formatQuantity } from "../../units/format.ts";
import { useClock } from "../clock/clock.tsx";
import { useText } from "../text/text.tsx";
import type { ChartGoal } from "./time-series-chart.tsx";
import {
  type ChartPoint,
  type ChartScale,
  type PlotPoint,
  plotPoints,
  seriesFacts,
} from "./series.ts";

type CoreText = DescriptorOf<CoreCatalogue>;

export interface ChartSummaryProps {
  /** The same points the chart shows; at least one. */
  points: readonly ChartPoint[];
  scale: ChartScale;
  range: ChartRange;
  /** The range's start, or `null` for All (which starts at the first point). */
  from: Date | null;
  to: Date;
  /** The user's calendar and date format. */
  prefs: DateDisplay;
  /** The goal line the chart shows, if any: the summary states it too. */
  goal?: ChartGoal;
}

/**
 * The chart's visible text alternative (spec #21 "Charting"): the reading count, the range and
 * its dates, and the first, lowest, highest and latest values with their dates. Descriptive
 * only: no change or delta figure. States the goal when the chart shows one. Values in the user's unit, dates in their timezone.
 */
export function ChartSummary({ points, scale, range, from, to, prefs, goal }: ChartSummaryProps) {
  const text = useText();
  const say = (descriptor: CoreText) => text(descriptor);
  const now = useClock().now();
  const facts = seriesFacts(plotPoints(points, scale.unit, prefs.timeZone));
  if (!facts) return null;
  const date = (instant: Date) => formatDateAsOf(instant, prefs, now);
  const span = { start: date(from ?? new Date(facts.first.time)), end: date(to) };
  const valueOn = (point: PlotPoint) =>
    say({
      key: "core.chart.valueOn",
      values: {
        value: formatQuantity({ value: point.value, unit: scale.unit }, scale.step),
        date: date(new Date(point.time)),
      },
    });
  const rows = [
    { key: "core.chart.first", point: facts.first },
    { key: "core.chart.lowest", point: facts.lowest },
    { key: "core.chart.highest", point: facts.highest },
    { key: "core.chart.latest", point: facts.latest },
  ] as const;

  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>
        {range === "All"
          ? say({ key: "core.chart.summary.all", values: { count: facts.count, ...span } })
          : say({
              key: "core.chart.summary.window",
              values: {
                count: facts.count,
                range: say({ key: `core.chart.lastRange.${range}` }),
                ...span,
              },
            })}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {rows.map(({ key, point }) => (
          <div key={key} className="contents">
            <dt className="text-text-muted">{say({ key })}</dt>
            <dd className="tabular-nums">{valueOn(point)}</dd>
          </div>
        ))}
        {goal && (
          <div className="contents">
            <dt className="text-text-muted">{say({ key: "core.chart.goal" })}</dt>
            <dd className="tabular-nums">{goal.label}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export interface ChartNoneInRangeProps {
  /** Any range but All, which always holds the latest point. */
  range: Exclude<ChartRange, "All">;
  /** The measurement's latest point, outside the range. */
  latest: ChartPoint;
  scale: ChartScale;
  /** The user's calendar and date format. */
  prefs: DateDisplay;
}

/** What a chart shows instead of axes when the range holds no points. */
export function ChartNoneInRange({ range, latest, scale, prefs }: ChartNoneInRangeProps) {
  const text = useText();
  const say = (descriptor: CoreText) => text(descriptor);
  const now = useClock().now();
  const [point] = plotPoints([latest], scale.unit, prefs.timeZone);
  if (!point) return null;
  return (
    <p className="text-text-muted">
      {say({
        key: "core.chart.noneInRange",
        values: {
          range: say({ key: `core.chart.lastRange.${range}` }),
          value: formatQuantity({ value: point.value, unit: scale.unit }, scale.step),
          date: formatDateAsOf(new Date(point.time), prefs, now),
        },
      })}
    </p>
  );
}
