import { useId } from "react";
import { ChartRange, rangeWindow } from "../../chart/range.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import {
  type DateDisplay,
  formatDateAsOf,
  formatDateRangeAsOf,
} from "../../time/date-time-format.ts";
import { formatQuantity } from "../../units/format.ts";
import { useClock } from "../clock/clock.tsx";
import { useText } from "../text/text.tsx";
import { type ChartPoint, type ChartScale, plotPoints, seriesFacts } from "./series.ts";

type CoreText = DescriptorOf<CoreCatalogue>;

/** Keeps a value and its spoken date apart for assistive technology; a bare `{" "}` is a literal. */
const WORD_SPACE = " ";

export interface ChartCaptionProps {
  /** The same points the chart shows. */
  points: readonly ChartPoint[];
  scale: ChartScale;
  /** The range the chart shows; its dates are the selected period. */
  range: ChartRange;
  /** The user's calendar and date format. */
  prefs: DateDisplay;
}

/**
 * A time-series chart's caption, under its title, in two lines: the selected period, "Last 3
 * months · Sep 18 – Dec 18", then the span of the readings in it and how many there are, "Dec 1 –
 * Dec 13 · 6 readings". The span is never stretched to the period. All has no period line, as it
 * starts at the first reading; with no readings there is no span line.
 */
export function ChartCaption({ points, scale, range, prefs }: ChartCaptionProps) {
  const text = useText();
  const say = (descriptor: CoreText) => text(descriptor);
  const now = useClock().now();
  const facts = seriesFacts(plotPoints(points, scale.unit, prefs.timeZone));
  // All has no `from`: it starts at the first reading, so its period would repeat the span.
  const period = rangeWindow(range, now, prefs.timeZone);
  if (!period.from && !facts) return null;
  return (
    <div className="text-text-muted flex flex-col text-sm tabular-nums">
      {period.from && range !== ChartRange.All && (
        <p>
          {say({
            key: "core.chart.period",
            values: {
              range: say({ key: `core.chart.lastRange.${range}` }),
              period: formatDateRangeAsOf(period.from, period.to, prefs, now),
            },
          })}
        </p>
      )}
      {facts && (
        <p>
          {say({
            key: "core.chart.caption",
            values: {
              span: formatDateRangeAsOf(
                new Date(facts.first.takenAt),
                new Date(facts.latest.takenAt),
                prefs,
                now,
              ),
              count: facts.count,
            },
          })}
        </p>
      )}
    </div>
  );
}

export interface ChartFactsProps {
  /** The same points the chart shows. */
  points: readonly ChartPoint[];
  scale: ChartScale;
  /** The range the chart shows, which the facts are limited to. */
  range: ChartRange;
  /** The user's calendar and date format. */
  prefs: DateDisplay;
  /**
   * How a formatted value is shown and read aloud when they differ, such as a scale's "7 / 10",
   * read "7 out of 10"; both as formatted by default.
   */
  words?: (formatted: string) => { shown: string; spoken: string };
}

/**
 * The facts under a time-series chart: its first, lowest and highest values, in a row below a
 * rule, headed by the period they cover ("In this period", or "Across all readings" for All). The
 * heading is an h4, under the chart's h3 title. The chart is hidden from assistive technology, so
 * with the caption these are its text; each date is read out but not shown, as the chart shows
 * where each value falls. The latest value is the page's own headline, so it isn't repeated.
 * Descriptive only: no change or delta figure.
 */
export function ChartFacts({
  points,
  scale,
  range,
  prefs,
  words = (formatted) => ({ shown: formatted, spoken: formatted }),
}: ChartFactsProps) {
  const text = useText();
  const now = useClock().now();
  const headingId = useId();
  const facts = seriesFacts(plotPoints(points, scale.unit, prefs.timeZone));
  if (!facts) return null;
  const rows = [
    ["core.chart.first", facts.first],
    ["core.chart.lowest", facts.lowest],
    ["core.chart.highest", facts.highest],
  ] as const;
  return (
    <div className="border-border @container flex flex-col gap-2 border-t pt-4">
      <h4 id={headingId} className="text-text-muted text-sm font-semibold">
        {text({
          key: range === ChartRange.All ? "core.chart.factsAll" : "core.chart.factsInPeriod",
        } satisfies CoreText)}
      </h4>
      <dl aria-labelledby={headingId} className="grid grid-cols-3 gap-4">
        {rows.map(([key, point]) => {
          const { shown, spoken } = words(
            formatQuantity({ value: point.value, unit: scale.unit }, scale.step),
          );
          return (
            <div key={key} className="flex flex-col @md:flex-row @md:items-baseline @md:gap-2">
              <dt className="text-text-muted text-sm">{text({ key } satisfies CoreText)}</dt>
              <dd className="font-semibold tabular-nums">
                {shown === spoken ? (
                  shown
                ) : (
                  <>
                    <span aria-hidden>{shown}</span>
                    <span className="sr-only">{spoken}</span>
                  </>
                )}
                <span className="sr-only">
                  {WORD_SPACE}
                  {text({
                    key: "core.chart.factTakenOn",
                    values: { date: formatDateAsOf(new Date(point.takenAt), prefs, now) },
                  } satisfies CoreText)}
                </span>
              </dd>
            </div>
          );
        })}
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
