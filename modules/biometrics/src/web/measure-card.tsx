import { useQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import {
  type DescriptorOf,
  formatDate,
  quantityDisplay,
  sparklineWindow,
  type TextDescriptor,
} from "@wellkin/core";
import { Sparkline, useClock, useText } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import {
  asAssessed,
  type DerivedValue,
  isRecorded,
  type Measure,
  measureName,
  type Reading,
  scaleOf,
} from "./display.ts";
import { cardPresentation } from "./measure-cards.ts";
import { metricValuesQuery } from "./metric-values-query.ts";
import { measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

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
  if ("derived" in latest) {
    body = <DerivedBody measure={measure} derived={latest.derived} {...{ measures, prefs }} />;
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
        <Headline value={display.format(latest.reading.value)} />
        <Collected takenAt={latest.reading.takenAt} prefs={prefs} />
        {/* Until its points load, neither: a trend could replace the way to its history. */}
        {!points.isSuccess ? null : presentation === "trend" ? (
          <Sparkline
            points={points.data ?? []}
            scale={{ unit: display.unit, step: display.step, minSpan: measure.minChartSpan }}
            {...window}
          />
        ) : (
          <span className="text-primary mt-auto inline-flex items-center gap-1 text-sm">
            {text({ key: "modules.biometrics.overview.viewHistory" } satisfies BiometricsText)}
            <ChevronRight aria-hidden className="size-4" />
          </span>
        )}
      </>
    );
  }

  return (
    <li>
      <Link
        to={measurePath(measure.id)}
        className="border-border bg-surface text-text hover:bg-selected/50 flex h-full flex-col gap-2 rounded-xl border p-4 no-underline"
      >
        <h3 className="text-text-strong text-xl">{text(measureName(measure))}</h3>
        {body}
      </Link>
    </li>
  );
}

function Headline({ value }: { value: string }) {
  return <p className="text-3xl font-bold tabular-nums">{value}</p>;
}

function Collected({ takenAt, prefs }: { takenAt: string; prefs: Prefs }) {
  const text = useText();
  return (
    <p className="text-text-muted text-sm">
      {text({
        key: "modules.biometrics.latest",
        values: { date: formatDate(new Date(takenAt), prefs.timeZone) },
      } satisfies BiometricsText)}
    </p>
  );
}

/** A scale's value out of its range, on a bar bounded by the scale's ends, with their labels. */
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
  const scale = scaleOf(measure);
  if (!scale) return null;
  const { value } = reading.value;
  const share = ((value - scale.min) / (scale.max - scale.min)) * 100;
  const end = (label: TextDescriptor | null, bound: number) =>
    label ? `${String(bound)} ${text(label)}` : String(bound);
  return (
    <>
      <Headline
        value={text({
          key: "modules.biometrics.overview.scaleValue",
          values: { value: String(value), max: String(scale.max) },
        } satisfies BiometricsText)}
      />
      {/* The value above states the reading; the bar only shows where it sits in the range. */}
      <div aria-hidden className="bg-border h-2 overflow-hidden rounded-full">
        <div className="bg-chart-series h-full rounded-full" style={{ width: `${share}%` }} />
      </div>
      <p className="text-text-muted flex justify-between gap-4 text-sm">
        <span>{end(scale.low, scale.min)}</span>
        <span className="text-right">{end(scale.high, scale.max)}</span>
      </p>
      <Collected takenAt={reading.takenAt} prefs={prefs} />
    </>
  );
}

/** A derived measure's value and the date of each input reading it was calculated from. */
function DerivedBody({
  measure,
  derived,
  measures,
  prefs,
}: {
  measure: Measure;
  derived: DerivedValue;
  measures: readonly Measure[];
  prefs: Prefs;
}) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  if (!derived.value) return null;
  const nameOf = (id: string) => {
    const input = measures.find((entry) => entry.id === id);
    return input ? text(measureName(input)) : id;
  };
  return (
    <>
      <Headline value={quantityDisplay(measure, prefs.unitSystem).format(derived.value)} />
      <p className="text-text-muted text-sm">{say({ key: "modules.biometrics.derived.inputs" })}</p>
      <ul className="text-sm">
        {derived.inputs.map(({ measure: input, takenAt }) =>
          takenAt === null ? null : (
            <li key={input}>
              {say({
                key: "modules.biometrics.derived.input",
                values: {
                  measure: nameOf(input),
                  date: formatDate(new Date(takenAt), prefs.timeZone),
                },
              })}
            </li>
          ),
        )}
      </ul>
    </>
  );
}
