import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  type ChartRange,
  DEFAULT_CHART_RANGE,
  formatDateRangeAsOf,
  formatQuantity,
  rangeWindow,
  quantityDisplay,
  type TextDescriptor,
} from "@wellkin/core";
import {
  Button,
  ChartNoneInRange,
  type ChartPoint,
  type ChartScale,
  RangePicker,
  TimeSeriesChart,
  useClock,
  useText,
} from "@wellkin/core/web";
import { Info } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import {
  isEarlierDefinition,
  type Measurement,
  measurementName,
  type RecordedMeasurement,
  scaleOf,
} from "./display.ts";
import { LatestReading } from "./latest-reading.tsx";
import { metricValuesQuery } from "./metric-values-query.ts";
import { rangeSummary } from "./range-summary.ts";
import { valueInput } from "./reading-fields.ts";
import { latestReadingQuery } from "./readings-query.ts";
import { type Prefs, useBiometricsText, useTakenOn, WORD_SPACE } from "./biometrics-text.ts";
import { useValueWords, ValueText } from "./value-text.tsx";

interface RecordedSummaryProps {
  measurement: RecordedMeasurement;
  prefs: Prefs;
}

/**
 * A recorded measurement's summary: its latest reading, the change and facts of the chosen range, and
 * its chart. Before the first reading there is no chart, only a pointer to recording one.
 */
export function RecordedSummary({ measurement, prefs }: RecordedSummaryProps) {
  const text = useText();
  const latest = useQuery(latestReadingQuery(useClient(), measurement.id));
  return (
    <MeasurementSummary
      measurement={measurement}
      prefs={prefs}
      headline={<LatestReading measurement={measurement} prefs={prefs} />}
      empty={
        <p className="text-text-muted">{text({ key: "modules.biometrics.overTime.empty" })}</p>
      }
      latest={latest.data}
      latestIsEarlier={Boolean(latest.data && isEarlierDefinition(measurement, latest.data))}
    />
  );
}

interface MeasurementSummaryProps {
  /** Recorded or derived: a derived measurement's points come from its metric just the same. */
  measurement: Measurement;
  prefs: Prefs;
  /** The latest value, large, with its date; or why there is none. */
  headline: ReactNode;
  /** Shown under the headline when there is no latest point, instead of the chart. */
  empty?: ReactNode;
  /** The latest point, `null` before there is one, `undefined` while it loads. */
  latest: ChartPoint | null | undefined;
  /**
   * The latest reading is under an earlier definition, so it is not on the chart and there may be
   * no reading to point to.
   */
  latestIsEarlier?: boolean;
}

/**
 * Any measurement's summary area in its detail: the headline, the neutral change since
 * the start of the chosen range, the chart with its range picker (3M first, never persisted) and the
 * range's first, lowest and highest readings. Only readings under the measurement's current definition
 * are charted and summarised; it says so when there are earlier ones.
 */
export function MeasurementSummary({
  measurement,
  prefs,
  headline,
  empty,
  latest,
  latestIsEarlier = false,
}: MeasurementSummaryProps) {
  const text = useText();
  const say = useBiometricsText();
  const valueWords = useValueWords();
  const titleId = useId();
  const client = useClient();
  const [range, setRange] = useState<ChartRange>(DEFAULT_CHART_RANGE);
  const now = useClock().now();
  const date = useTakenOn(prefs.timeZone);
  const span = rangeWindow(range, now, prefs.timeZone);
  const points = useQuery({
    ...metricValuesQuery(client, measurement, span.from?.toISOString()),
    enabled: Boolean(latest),
  });

  // The latest point decides whether there is a chart at all; until it loads, show nothing.
  if (latest === undefined) return null;

  const display = quantityDisplay(measurement, prefs.unitSystem);
  const ends = scaleOf(measurement);
  const label = (end: TextDescriptor | null) => (end ? text(end) : undefined);
  const scale: ChartScale = {
    unit: display.unit,
    step: display.step,
    minSpan: measurement.minChartSpan,
    // A scale's y-axis is fixed to its bounds, each end labelled with what it means.
    bounds: ends
      ? {
          min: ends.min,
          max: ends.max,
          lowLabel: label(ends.low),
          highLabel: label(ends.high),
        }
      : undefined,
  };
  const { hint } = valueInput(measurement, display, text);
  // A reading may be up to five minutes ahead of this device's clock.
  const lastTaken = points.data?.at(-1)?.takenAt;
  const to = lastTaken && Date.parse(lastTaken) > now.getTime() ? new Date(lastTaken) : now;
  const chart = { scale, from: span.from, to, timeZone: prefs.timeZone };
  const summary = points.data ? rangeSummary(points.data, scale, prefs.timeZone) : null;
  const quantity = (value: number) => formatQuantity({ value, unit: scale.unit }, scale.step);
  const words = (formatted: string) => valueWords(formatted, display.bounds);

  return (
    <div className="card flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        {headline}
        {latest === null && empty}
        {summary?.change && !latestIsEarlier && (
          <ChangeLine {...summary.change} format={quantity} date={date} />
        )}
      </div>
      {latest !== null && (
        <section aria-labelledby={titleId} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="flex flex-col gap-1">
              <h3 id={titleId} className="text-text-strong text-lg font-semibold">
                {say({
                  key: "modules.biometrics.overTime.title",
                  values: { measurement: text(measurementName(measurement)) },
                })}
              </h3>
              {summary && (
                <p className="text-text-muted text-sm tabular-nums">
                  {say({
                    key: "modules.biometrics.detail.chartCaption",
                    values: {
                      span: formatDateRangeAsOf(
                        new Date(summary.first.takenAt),
                        new Date(summary.latest.takenAt),
                        prefs.timeZone,
                        now,
                      ),
                      count: summary.count,
                    },
                  })}
                </p>
              )}
            </div>
            <RangePicker value={range} onChange={setRange} />
          </div>
          {measurement.hasEarlierReadings && (
            <p className="flex items-start gap-2 text-sm">
              <Info aria-hidden className="text-text-muted size-4 shrink-0 translate-y-0.5" />
              {say({ key: "modules.biometrics.overTime.earlierDefinition" })}
            </p>
          )}
          {points.isError ? (
            <div role="alert" className="flex flex-wrap items-center gap-4">
              <p>{say({ key: "modules.biometrics.overTime.failed" })}</p>
              <Button variant="secondary" onClick={() => void points.refetch()}>
                {text({ key: "core.actions.tryAgain" })}
              </Button>
            </div>
          ) : summary === null ? (
            points.data &&
            range !== "All" &&
            !latestIsEarlier && (
              <ChartNoneInRange
                range={range}
                latest={latest}
                scale={scale}
                timeZone={prefs.timeZone}
              />
            )
          ) : (
            <>
              <TimeSeriesChart points={points.data ?? []} {...chart} />
              {/*
               * The chart is hidden from assistive technology: these facts are its text. Each
               * date is read out but not shown, as the chart shows where each value falls.
               */}
              <dl className="border-border @container grid grid-cols-3 gap-4 border-t pt-4">
                {(
                  [
                    ["core.chart.first", summary.first],
                    ["core.chart.lowest", summary.lowest],
                    ["core.chart.highest", summary.highest],
                  ] as const
                ).map(([key, point]) => (
                  <div
                    key={key}
                    className="flex flex-col @md:flex-row @md:items-baseline @md:gap-2"
                  >
                    <dt className="text-text-muted text-sm">{text({ key })}</dt>
                    <dd className="font-semibold tabular-nums">
                      <ValueText words={words(quantity(point.value))} />
                      <span className="sr-only">
                        {WORD_SPACE}
                        {say({
                          key: "modules.biometrics.detail.factTakenOn",
                          values: { date: date(point.takenAt) },
                        })}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              {hint && <p className="text-text-muted text-sm">{text(hint)}</p>}
            </>
          )}
        </section>
      )}
    </div>
  );
}

/**
 * The change since the range's first reading, in neutral words: no colour, no arrow. A change is a
 * difference, not a value out of a scale's top, so a scale's reads as a bare signed number.
 */
function ChangeLine({
  difference,
  since,
  format,
  date,
}: {
  difference: number;
  since: string;
  format: (value: number) => string;
  date: (iso: string) => string;
}) {
  const say = useBiometricsText();
  const sign = difference > 0 ? "+" : "−";
  return (
    <p className="text-text-muted tabular-nums">
      {difference === 0
        ? say({
            key: "modules.biometrics.detail.noChange",
            values: { date: date(since) },
          })
        : say({
            key: "modules.biometrics.detail.change",
            values: {
              change: `${sign}${format(Math.abs(difference))}`,
              date: date(since),
            },
          })}
    </p>
  );
}
