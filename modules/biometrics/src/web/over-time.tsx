import { useQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import {
  type ChartRange,
  DEFAULT_CHART_RANGE,
  type DescriptorOf,
  rangeWindow,
  quantityDisplay,
  type TextDescriptor,
} from "@wellkin/core";
import {
  Button,
  ChartNoneInRange,
  type ChartPoint,
  type ChartScale,
  ChartSummary,
  RangePicker,
  TimeSeriesChart,
  useClock,
  useText,
} from "@wellkin/core/web";
import { Info } from "lucide-react";
import { useId, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { isEarlierDefinition, type Measure, type RecordedMeasure, scaleOf } from "./display.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { valueInput } from "./reading-fields.ts";
import { latestReadingQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface OverTimeProps {
  measure: RecordedMeasure;
  prefs: Prefs;
}

/**
 * The measure detail's "Over time" chart (spec #21 "Charting"): a range picker that opens on 3M and
 * is never persisted, core's chart and its visible text summary. It charts only readings under the
 * measure's current definition, and says so when there are earlier ones. Before the first reading
 * there is no chart card, only a pointer to recording a reading.
 */
export function OverTime({ measure, prefs }: OverTimeProps) {
  const latest = useQuery(latestReadingQuery(useClient(), measure.id));
  return (
    <OverTimeChart
      measure={measure}
      prefs={prefs}
      latest={latest.data}
      latestIsEarlier={Boolean(latest.data && isEarlierDefinition(measure, latest.data))}
    />
  );
}

interface OverTimeChartProps {
  /** Recorded or derived: a derived measure's points come from its metric just the same. */
  measure: Measure;
  prefs: Prefs;
  /** The latest point, `null` before there is one, `undefined` while it loads. */
  latest: ChartPoint | null | undefined;
  /**
   * The latest reading is under an earlier definition, so it is not on the chart and there may be
   * no reading to point to.
   */
  latestIsEarlier?: boolean;
}

/** The "Over time" card of any measure, given its latest point. */
export function OverTimeChart({
  measure,
  prefs,
  latest,
  latestIsEarlier = false,
}: OverTimeChartProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const titleId = useId();
  const client = useClient();
  const [range, setRange] = useState<ChartRange>(DEFAULT_CHART_RANGE);
  const now = useClock().now();
  const span = rangeWindow(range, now, prefs.timeZone);
  const points = useQuery({
    ...metricValuesQuery(client, measure, span.from?.toISOString()),
    enabled: Boolean(latest),
  });

  // The latest reading decides whether there is a chart at all; until it loads, show nothing.
  if (latest === undefined) return null;
  if (latest === null) {
    return <p className="text-text-muted">{say({ key: "modules.biometrics.overTime.empty" })}</p>;
  }

  const display = quantityDisplay(measure, prefs.unitSystem);
  const ends = scaleOf(measure);
  const label = (end: TextDescriptor | null) => (end ? text(end) : undefined);
  const scale: ChartScale = {
    unit: display.unit,
    step: display.step,
    minSpan: measure.minChartSpan,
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
  const { hint } = valueInput(measure, display, text);
  // A reading may be up to five minutes ahead of this device's clock.
  const lastTaken = points.data?.at(-1)?.takenAt;
  const to = lastTaken && Date.parse(lastTaken) > now.getTime() ? new Date(lastTaken) : now;
  const chart = { scale, from: span.from, to, timeZone: prefs.timeZone };

  return (
    <section
      aria-labelledby={titleId}
      className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 id={titleId} className="text-text-strong text-lg font-semibold">
          {say({ key: "modules.biometrics.overTime.title" })}
        </h3>
        <RangePicker value={range} onChange={setRange} />
      </div>
      {measure.hasEarlierReadings && (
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
      ) : points.data === undefined ? null : points.data.length === 0 ? (
        range !== "All" &&
        !latestIsEarlier && (
          <ChartNoneInRange range={range} latest={latest} scale={scale} timeZone={prefs.timeZone} />
        )
      ) : (
        <>
          <TimeSeriesChart points={points.data} {...chart} />
          {hint && <p className="text-text-muted text-sm">{text(hint)}</p>}
          <ChartSummary points={points.data} range={range} {...chart} />
        </>
      )}
    </section>
  );
}
