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
  type Measure,
  measureName,
  type Reading,
  scaleOf,
} from "./display.ts";
import { DerivedInputs } from "./derived-inputs.tsx";
import { cardPresentation } from "./measure-cards.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { measurePath } from "./paths.ts";
import {
  type BiometricsText,
  type Prefs,
  useBiometricsText,
  useTakenOn,
} from "./biometrics-text.ts";

/** What a card shows of its measure: its latest reading, or a derived measure's value. */
export type CardLatest = { reading: Reading } | { derived: DerivedValue };

interface MeasureCardProps {
  measure: Measure;
  latest: CardLatest;
  /** Every measure, to name a derived measure's inputs. */
  measures: readonly Measure[];
  prefs: Prefs;
}

/**
 * A measure's card on Overview, leading to its detail, presented as `cardPresentation` chooses.
 * Neutral throughout: no value is coloured as good or bad.
 */
export function MeasureCard({ measure, latest, measures, prefs }: MeasureCardProps) {
  const text = useText();
  const client = useClient();
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(useClock().now(), prefs.timeZone);
  // Only a quantity draws a trend; the other presentations never need its points.
  const points = useQuery({
    ...metricValuesQuery(client, measure, window.from.toISOString()),
    enabled: isRecorded(measure) && !measure.scale,
  });
  const presentation = cardPresentation(measure, points.data?.length ?? 0);

  let body: ReactNode = null;
  // Shown beside the card's link rather than in it, as it holds links of its own.
  let footer: ReactNode = null;
  if ("derived" in latest) {
    const { derived } = latest;
    if (derived.value) {
      body = <Headline value={quantityDisplay(measure, prefs.unitSystem).format(derived.value)} />;
      footer = <DerivedInputsFooter derived={derived} {...{ measures, prefs }} />;
    }
  } else if (presentation === "scale") {
    body = (
      <ScaleBody
        measure={asAssessed(measure, latest.reading)}
        reading={latest.reading}
        prefs={prefs}
      />
    );
  } else {
    const display = quantityDisplay(asAssessed(measure, latest.reading), prefs.unitSystem);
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
              scale={{ unit: display.unit, step: display.step, minSpan: measure.minChartSpan }}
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
                values: { measurement: text(measureName(measure)) },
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
        {/* Stretched over the whole card, so all of it leads to the measure; a footer's links are
            positioned above it. */}
        <Link
          to={measurePath(measure.id)}
          className="text-text flex grow flex-col gap-2 no-underline after:absolute after:inset-0 after:rounded-2xl"
        >
          <h3 className="text-text-strong text-xl">{text(measureName(measure))}</h3>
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
  measure,
  reading,
  prefs,
}: {
  measure: Measure;
  reading: Reading;
  prefs: Prefs;
}) {
  const text = useText();
  const say = useBiometricsText();
  const scale = scaleOf(measure);
  if (!scale) return null;
  const { value } = reading.value;
  const valueOfMax = { value: String(value), max: String(scale.max) };
  const share = ((value - scale.min) / (scale.max - scale.min)) * 100;
  const end = (label: TextDescriptor | null, bound: number) =>
    label ? `${String(bound)} ${text(label)}` : String(bound);
  return (
    <>
      {/* Shown "7 / 10", but read in words: a screen reader would say "slash". */}
      <p className="text-3xl font-bold tabular-nums">
        <span aria-hidden>
          {say({ key: "modules.biometrics.overview.scaleValue", values: valueOfMax })}
        </span>
        <span className="sr-only">
          {say({ key: "modules.biometrics.overview.scaleValueSpoken", values: valueOfMax })}
        </span>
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
  measures,
  prefs,
}: {
  derived: DerivedValue;
  measures: readonly Measure[];
  prefs: Prefs;
}) {
  const say = useBiometricsText();
  return (
    <div className="text-text-muted group-hover:text-text text-sm">
      <p>{say({ key: "modules.biometrics.derived.inputs" })}</p>
      <DerivedInputs inputs={derived.inputs} measures={measures} prefs={prefs} inline />
    </div>
  );
}
