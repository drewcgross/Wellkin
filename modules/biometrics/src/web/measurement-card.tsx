import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay, sparklineWindow, type TextDescriptor } from "@wellkin/core";
import { type ChartScale, Sparkline, useClock, useText, useDateAsOf } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  asAssessed,
  chartScaleOf,
  type DerivedValue,
  isEarlierDefinition,
  type Measurement,
  measurementName,
  type Reading,
  scaleOf,
} from "./display.ts";
import { ChangeLine } from "./change-line.tsx";
import { DerivedInputs } from "./derived-inputs.tsx";
import { cardPresentation } from "./measurement-cards.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { rangeSummary } from "./range-summary.ts";
import { useValueWords, ValueText } from "./value-text.tsx";
import { measurementPath } from "./paths.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

/** What a card shows of its measurement: its latest reading, or a derived measurement's value. */
export type CardLatest = { reading: Reading } | { derived: DerivedValue };

interface MeasurementCardProps {
  measurement: Measurement;
  latest: CardLatest;
  /** Every measurement, to name a derived measurement's inputs. */
  measurements: readonly Measurement[];
  prefs: Prefs;
}

/**
 * A measurement's card on Overview, leading to its detail, presented as `cardPresentation` chooses.
 * Neutral throughout: no value is coloured as good or bad.
 */
export function MeasurementCard({
  measurement,
  latest,
  measurements,
  prefs,
}: MeasurementCardProps) {
  const client = useClient();
  const takenOn = useDateAsOf(prefs);
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(useClock().now(), prefs.timeZone);
  // The points over the trend's window: a quantity's trend, and every card's change. None for a
  // derived measurement without a value: there is nothing to compare.
  const points = useQuery({
    ...metricValuesQuery(client, measurement, window.from.toISOString()),
    enabled: !("derived" in latest) || latest.derived.value !== null,
  });
  const presentation = cardPresentation(measurement, points.data?.length ?? 0);
  // The change since the first of the points, where two can be compared. A latest reading under an
  // earlier definition isn't among the points, so they can't show how it came to be.
  const changeLine = (scale: ChartScale) => {
    const comparable =
      points.isSuccess &&
      ("derived" in latest || !isEarlierDefinition(measurement, latest.reading));
    const change = comparable ? rangeSummary(points.data, scale, prefs.timeZone)?.change : null;
    return change ? (
      <ChangeLine
        {...change}
        scale={scale}
        date={takenOn}
        className="group-hover:text-text text-sm"
      />
    ) : null;
  };

  let body: ReactNode = null;
  // Shown beside the card's link rather than in it, as it holds links of its own.
  let footer: ReactNode = null;
  if ("derived" in latest) {
    const { derived } = latest;
    if (derived.value) {
      const display = quantityDisplay(measurement, prefs.unitSystem);
      body = (
        <>
          <Headline value={display.format(derived.value)} />
          {changeLine(chartScaleOf(measurement, display))}
        </>
      );
      footer = <DerivedInputsFooter derived={derived} {...{ measurements, prefs }} />;
    }
  } else if (presentation === "scale") {
    body = (
      <ScaleBody
        measurement={asAssessed(measurement, latest.reading)}
        reading={latest.reading}
        prefs={prefs}
        changeLine={changeLine}
      />
    );
  } else {
    const display = quantityDisplay(asAssessed(measurement, latest.reading), prefs.unitSystem);
    const scale = chartScaleOf(measurement, display);
    // As for the change, a latest reading under an earlier definition has no trend; and a trend
    // needs more points than a change to have a shape.
    const trend =
      points.isSuccess &&
      presentation === "trend" &&
      !isEarlierDefinition(measurement, latest.reading);
    body = (
      <ValueBeside
        value={<Headline value={display.format(latest.reading.value)} />}
        details={
          <>
            {changeLine(scale)}
            <LastRecorded takenAt={latest.reading.takenAt} prefs={prefs} />
          </>
        }
      >
        {trend ? (
          // Always beside, so cards keep one shape: a trend reads even narrow, and the details
          // wrap first.
          <div className="min-w-12 grow basis-12">
            <Sparkline points={points.data} scale={scale} fill {...window} />
          </div>
        ) : null}
        {/* Until its points load, neither: a trend could replace the way to its history. A bare
            chevron, named for a screen reader only. */}
        {!points.isSuccess || trend ? null : <HistoryChevron measurement={measurement} />}
      </ValueBeside>
    );
  }

  return (
    <CardShell measurement={measurement} footer={footer}>
      {body}
    </CardShell>
  );
}

/**
 * The card of a measurement chosen for Overview that has no value: not recorded yet, or, for a derived
 * one, unavailable. Says which in words, never with a value or trend. An unavailable one names the
 * inputs with no reading, as its detail does.
 */
export function NoValueCard({
  measurement,
  state,
  latest,
  measurements,
  prefs,
}: {
  measurement: Measurement;
  state: "notRecorded" | "unavailable";
  /** What was read of it: an unavailable derived measurement's names its inputs. Undefined if unread. */
  latest?: CardLatest | undefined;
  /** Every measurement, to name a derived measurement's inputs. */
  measurements: readonly Measurement[];
  prefs: Prefs;
}) {
  const text = useText();
  const derived = latest && "derived" in latest ? latest.derived : undefined;
  const missing = derived?.inputs.filter(({ value }) => value === null) ?? [];
  return (
    <CardShell
      measurement={measurement}
      footer={
        missing.length > 0 ? (
          <div className="text-text-muted group-hover:text-text text-sm">
            <DerivedInputs inputs={missing} measurements={measurements} prefs={prefs} inline />
          </div>
        ) : null
      }
    >
      <div className="flex items-end justify-between gap-4">
        <p className="text-text-muted group-hover:text-text text-sm">
          {state === "notRecorded"
            ? text({ key: "core.chart.notRecordedYet" })
            : text({ key: "modules.biometrics.derived.unavailable" } satisfies BiometricsText)}
        </p>
        <HistoryChevron measurement={measurement} />
      </div>
    </CardShell>
  );
}

/** A card leading to `measurement`'s detail: its name over `children`, and a `footer` of its own links. */
function CardShell({
  measurement,
  footer,
  children,
}: {
  measurement: Measurement;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const text = useText();
  return (
    <li>
      {/* On hover its muted text turns full strength: the tint leaves it short of 4.5:1. */}
      <div className="card text-text hover:bg-selected/50 group relative flex h-full flex-col gap-1 p-4">
        {/* Stretched over the whole card, so all of it leads to the measurement; a footer's links are
            positioned above it. */}
        <Link
          to={measurementPath(measurement.id)}
          className="text-text flex grow flex-col gap-1 no-underline after:absolute after:inset-0 after:rounded-2xl"
        >
          <h3 className="text-text-strong text-base font-semibold">
            {text(measurementName(measurement))}
          </h3>
          {children}
        </Link>
        {footer}
      </div>
    </li>
  );
}

/**
 * The latest value over its `details` (when it was recorded, and any change), with `children` (a trend,
 * a scale's bar, or the way to its history) beside them, or below them where the card is too narrow.
 */
function ValueBeside({
  value,
  details,
  wrap = false,
  children,
}: {
  value: ReactNode;
  details: ReactNode;
  /** Whether what is beside may move below the value, where it can't be read at its narrowest. */
  wrap?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`flex items-center gap-x-4 gap-y-2 ${wrap ? "flex-wrap" : ""}`}>
      <div className="flex min-w-0 flex-col">
        {value}
        {details}
      </div>
      {children}
    </div>
  );
}

/** The way to a measurement's history where no trend leads there: a bare chevron, named for a screen reader. */
function HistoryChevron({ measurement }: { measurement: Measurement }) {
  const text = useText();
  return (
    <span className="text-primary ml-auto self-end">
      <ChevronRight aria-hidden className="size-5" />
      <span className="sr-only">
        {text({
          key: "modules.biometrics.overview.viewMeasurementHistory",
          values: { measurement: text(measurementName(measurement)) },
        } satisfies BiometricsText)}
      </span>
    </span>
  );
}

/** A scale's bar beside the value: below it where the bar and its end labels won't fit. */
function ScaleBar({ children }: { children: ReactNode }) {
  return <div className="flex min-w-28 grow basis-28 flex-col gap-1">{children}</div>;
}

function Headline({ value }: { value: ReactNode }) {
  return <p className="text-2xl font-bold tabular-nums">{value}</p>;
}

function LastRecorded({ takenAt, prefs }: { takenAt: string; prefs: Prefs }) {
  const text = useText();
  const takenOn = useDateAsOf(prefs);
  return (
    <p className="text-text-muted group-hover:text-text text-sm">
      {text({
        key: "modules.biometrics.latest",
        values: { date: takenOn(takenAt) },
      } satisfies BiometricsText)}
    </p>
  );
}

/** A scale's value over the top of its range, beside a bar bounded by the scale's ends, with their labels. */
function ScaleBody({
  measurement,
  reading,
  prefs,
  changeLine,
}: {
  measurement: Measurement;
  reading: Reading;
  prefs: Prefs;
  /** The change since the first point compared, written in the scale's terms; null if none. */
  changeLine: (scale: ChartScale) => ReactNode;
}) {
  const text = useText();
  const valueWords = useValueWords();
  const scale = scaleOf(measurement);
  if (!scale) return null;
  const { value } = reading.value;
  const display = quantityDisplay(measurement, prefs.unitSystem);
  const share = ((value - scale.min) / (scale.max - scale.min)) * 100;
  const end = (label: TextDescriptor | null, bound: number) =>
    label ? `${String(bound)} ${text(label)}` : String(bound);
  return (
    <ValueBeside
      value={
        <Headline
          value={<ValueText words={valueWords(display.format(reading.value), display.bounds)} />}
        />
      }
      details={
        <>
          {changeLine(chartScaleOf(measurement, display))}
          <LastRecorded takenAt={reading.takenAt} prefs={prefs} />
        </>
      }
      wrap
    >
      <ScaleBar>
        {/* The value beside it states the reading; the bar only shows where it sits in the range. */}
        <div aria-hidden className="bg-border h-2 overflow-hidden rounded-full">
          <div className="bg-chart-series h-full rounded-full" style={{ width: `${share}%` }} />
        </div>
        <p className="text-text-muted group-hover:text-text flex justify-between gap-2 text-xs">
          <span>{end(scale.low, scale.min)}</span>
          <span className="text-right">{end(scale.high, scale.max)}</span>
        </p>
      </ScaleBar>
    </ValueBeside>
  );
}

/** The value of each input reading a derived measurement was calculated from. */
function DerivedInputsFooter({
  derived,
  measurements,
  prefs,
}: {
  derived: DerivedValue;
  measurements: readonly Measurement[];
  prefs: Prefs;
}) {
  const say = useBiometricsText();
  return (
    <div className="text-text-muted group-hover:text-text text-sm">
      <p>{say({ key: "modules.biometrics.derived.inputs" })}</p>
      <DerivedInputs inputs={derived.inputs} measurements={measurements} prefs={prefs} inline />
    </div>
  );
}
