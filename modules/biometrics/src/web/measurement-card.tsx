import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay, sparklineWindow, type TextDescriptor } from "@wellkin/core";
import { Sparkline, useClock, useText } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  asAssessed,
  type DerivedValue,
  isRecorded,
  type Measurement,
  measurementName,
  type Reading,
  scaleOf,
} from "./display.ts";
import { DerivedInputs } from "./derived-inputs.tsx";
import { cardPresentation } from "./measurement-cards.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { useValueWords, ValueText } from "./value-text.tsx";
import { measurementPath } from "./paths.ts";
import {
  type BiometricsText,
  type Prefs,
  useBiometricsText,
  useTakenOn,
} from "./biometrics-text.ts";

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
  const text = useText();
  const client = useClient();
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(useClock().now(), prefs.timeZone);
  // Only a quantity draws a trend; the other presentations never need its points.
  const points = useQuery({
    ...metricValuesQuery(client, measurement, window.from.toISOString()),
    enabled: isRecorded(measurement) && !measurement.scale,
  });
  const presentation = cardPresentation(measurement, points.data?.length ?? 0);

  let body: ReactNode = null;
  // Shown beside the card's link rather than in it, as it holds links of its own.
  let footer: ReactNode = null;
  if ("derived" in latest) {
    const { derived } = latest;
    if (derived.value) {
      body = (
        <Headline value={quantityDisplay(measurement, prefs.unitSystem).format(derived.value)} />
      );
      footer = <DerivedInputsFooter derived={derived} {...{ measurements, prefs }} />;
    }
  } else if (presentation === "scale") {
    body = (
      <ScaleBody
        measurement={asAssessed(measurement, latest.reading)}
        reading={latest.reading}
        prefs={prefs}
      />
    );
  } else {
    const display = quantityDisplay(asAssessed(measurement, latest.reading), prefs.unitSystem);
    body = (
      <>
        {/* The trend sits beside the value, wrapping below it where the card is narrow. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-2">
            <Headline value={display.format(latest.reading.value)} />
            <LastRecorded takenAt={latest.reading.takenAt} prefs={prefs} />
          </div>
          {points.isSuccess && presentation === "trend" ? (
            <Sparkline
              points={points.data ?? []}
              scale={{ unit: display.unit, step: display.step, minSpan: measurement.minChartSpan }}
              {...window}
            />
          ) : null}
        </div>
        {/* Until its points load, neither: a trend could replace the way to its history. A bare
            chevron, named for a screen reader only. */}
        {!points.isSuccess || presentation === "trend" ? null : (
          <span className="text-primary mt-auto self-end">
            <ChevronRight aria-hidden className="size-5" />
            <span className="sr-only">
              {text({
                key: "modules.biometrics.overview.viewMeasurementHistory",
                values: { measurement: text(measurementName(measurement)) },
              } satisfies BiometricsText)}
            </span>
          </span>
        )}
      </>
    );
  }

  return (
    <li>
      {/* On hover its muted text turns full strength: the tint leaves it short of 4.5:1. */}
      <div className="card text-text hover:bg-selected/50 group relative flex h-full flex-col gap-2 p-4">
        {/* Stretched over the whole card, so all of it leads to the measurement; a footer's links are
            positioned above it. */}
        <Link
          to={measurementPath(measurement.id)}
          className="text-text flex grow flex-col gap-2 no-underline after:absolute after:inset-0 after:rounded-2xl"
        >
          <h3 className="text-text-strong text-xl">{text(measurementName(measurement))}</h3>
          {body}
        </Link>
        {footer}
      </div>
    </li>
  );
}

function Headline({ value }: { value: string }) {
  return <p className="text-3xl font-bold tabular-nums">{value}</p>;
}

function LastRecorded({ takenAt, prefs }: { takenAt: string; prefs: Prefs }) {
  const text = useText();
  const takenOn = useTakenOn(prefs.timeZone);
  return (
    <p className="text-text-muted group-hover:text-text text-sm">
      {text({
        key: "modules.biometrics.latest",
        values: { date: takenOn(takenAt) },
      } satisfies BiometricsText)}
    </p>
  );
}

/** A scale's value over the top of its range, on a bar bounded by the scale's ends, with their labels. */
function ScaleBody({
  measurement,
  reading,
  prefs,
}: {
  measurement: Measurement;
  reading: Reading;
  prefs: Prefs;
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
    <>
      <p className="text-3xl font-bold tabular-nums">
        <ValueText words={valueWords(display.format(reading.value), display.bounds)} />
      </p>
      {/* The value above states the reading; the bar only shows where it sits in the range. */}
      <div aria-hidden className="bg-border h-2 overflow-hidden rounded-full">
        <div className="bg-chart-series h-full rounded-full" style={{ width: `${share}%` }} />
      </div>
      <p className="text-text-muted group-hover:text-text flex justify-between gap-4 text-sm">
        <span>{end(scale.low, scale.min)}</span>
        <span className="text-right">{end(scale.high, scale.max)}</span>
      </p>
      <LastRecorded takenAt={reading.takenAt} prefs={prefs} />
    </>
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
