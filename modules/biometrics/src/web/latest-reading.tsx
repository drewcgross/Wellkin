import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay } from "@wellkin/core";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type RecordedMeasure } from "./display.ts";
import { latestReadingQuery } from "./readings-query.ts";
import { type Prefs, useBiometricsText, takenOn } from "./biometrics-text.ts";

interface LatestProps {
  measure: RecordedMeasure;
  prefs: Prefs;
}

/**
 * The detail's headline: when the latest reading was taken ("Latest, <date>"), then its value
 * large, the unit set smaller beside the number.
 */
export function LatestReading({ measure, prefs }: LatestProps) {
  const say = useBiometricsText();
  const latest = useQuery(latestReadingQuery(useClient(), measure.id));
  // Loading and failure show nothing here: the page itself has loaded, and a failed read is
  // retried on the next refetch.
  if (latest.data === undefined) return null;
  if (latest.data === null) {
    return <p className="text-text-muted">{say({ key: "modules.biometrics.noReadings" })}</p>;
  }
  const display = quantityDisplay(asAssessed(measure, latest.data), prefs.unitSystem);
  return (
    <div className="flex flex-col gap-1">
      <p className="text-text-muted text-sm">
        {say({
          key: "modules.biometrics.latest",
          values: { date: takenOn(latest.data.takenAt, prefs.timeZone) },
        })}
      </p>
      <BigValue {...display.parts(latest.data.value)} />
      <DefinitionLabel label={definitionLabel(measure, latest.data)} />
    </div>
  );
}

const WORD_SPACE = " ";

/** A key value as the detail shows it: the number large, its unit smaller beside it. */
export function BigValue({ number, unit }: { number: string; unit: string }) {
  return (
    <p className="flex items-baseline gap-2 tabular-nums">
      <span className="text-text-strong text-5xl font-bold">{number}</span>
      {/* The space keeps the value whole for assistive technology and copying; the flex layout
          drops it. */}
      {unit && WORD_SPACE}
      {unit && <span className="text-text-muted text-xl font-semibold">{unit}</span>}
    </p>
  );
}

/** A measure list item's latest value; nothing before the first reading. */
export function LatestSummary({ measure, prefs }: LatestProps) {
  const latest = useQuery(latestReadingQuery(useClient(), measure.id));
  if (!latest.data) return null;
  return (
    <span className="text-sm tabular-nums">
      {quantityDisplay(asAssessed(measure, latest.data), prefs.unitSystem).format(
        latest.data.value,
      )}
    </span>
  );
}
