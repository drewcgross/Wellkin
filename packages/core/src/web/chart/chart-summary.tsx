import type { ChartRange } from "../../chart/range.ts";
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
  /** The user's calendar and date format. */
  prefs: DateDisplay;
}

/**
 * A time-series chart's caption, under its title: the span of the readings it shows and how many
 * there are, "Mar 3 – Apr 2 · 12 readings". Nothing while there are none.
 */
export function ChartCaption({ points, scale, prefs }: ChartCaptionProps) {
  const text = useText();
  const now = useClock().now();
  const facts = seriesFacts(plotPoints(points, scale.unit, prefs.timeZone));
  if (!facts) return null;
  const span = formatDateRangeAsOf(
    new Date(facts.first.takenAt),
    new Date(facts.latest.takenAt),
    prefs,
    now,
  );
  return (
    <p className="text-text-muted text-sm tabular-nums">
      {text({
        key: "core.chart.caption",
        values: { span, count: facts.count },
      } satisfies CoreText)}
    </p>
  );
}

export interface ChartFactsProps {
  /** The same points the chart shows. */
  points: readonly ChartPoint[];
  scale: ChartScale;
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
 * rule. The chart is hidden from assistive technology, so with the caption these are its text;
 * each date is read out but not shown, as the chart shows where each value falls. The latest value
 * is the page's own headline, so it isn't repeated. Descriptive only: no change or delta figure.
 */
export function ChartFacts({
  points,
  scale,
  prefs,
  words = (formatted) => ({ shown: formatted, spoken: formatted }),
}: ChartFactsProps) {
  const text = useText();
  const now = useClock().now();
  const facts = seriesFacts(plotPoints(points, scale.unit, prefs.timeZone));
  if (!facts) return null;
  const rows = [
    ["core.chart.first", facts.first],
    ["core.chart.lowest", facts.lowest],
    ["core.chart.highest", facts.highest],
  ] as const;
  return (
    <dl className="border-border @container grid grid-cols-3 gap-4 border-t pt-4">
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
