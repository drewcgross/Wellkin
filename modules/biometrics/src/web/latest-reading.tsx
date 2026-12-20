import { useDateAsOf } from "@wellkin/core/web";
import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay } from "@wellkin/core";
import { BigValue } from "./big-value.tsx";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type RecordedMeasurement } from "./display.ts";
import { latestReadingQuery } from "./readings-query.ts";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";
import { useValueWords, ValueText } from "./value-text.tsx";

interface LatestProps {
  measurement: RecordedMeasurement;
  prefs: Prefs;
}

/**
 * The detail's headline: "Latest reading" with the day it was taken across from it, then its value
 * large below, the unit set smaller beside the number.
 */
export function LatestReading({ measurement, prefs }: LatestProps) {
  const say = useBiometricsText();
  const valueWords = useValueWords();
  const takenOn = useDateAsOf(prefs);
  const latest = useQuery(latestReadingQuery(useClient(), measurement.id));
  // Loading and failure show nothing here: the page itself has loaded, and a failed read is
  // retried on the next refetch.
  if (latest.data === undefined) return null;
  if (latest.data === null) {
    return <p className="text-text-muted">{say({ key: "modules.biometrics.noReadings" })}</p>;
  }
  const display = quantityDisplay(asAssessed(measurement, latest.data), prefs.unitSystem);
  const parts = display.parts(latest.data.value);
  const words = valueWords(parts.number, display.bounds);
  return (
    <div className="flex flex-col gap-1">
      <div className="text-text-muted flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <p>{say({ key: "modules.biometrics.detail.latestReading" })}</p>
        <p>
          <time dateTime={latest.data.takenAt}>{takenOn(latest.data.takenAt)}</time>
        </p>
      </div>
      <BigValue {...parts} number={words.shown} spoken={words.spoken} />
      <DefinitionLabel label={definitionLabel(measurement, latest.data)} />
    </div>
  );
}

/** A measurement list item's latest value; nothing before the first reading. */
export function LatestSummary({ measurement, prefs }: LatestProps) {
  const valueWords = useValueWords();
  const latest = useQuery(latestReadingQuery(useClient(), measurement.id));
  if (!latest.data) return null;
  const display = quantityDisplay(asAssessed(measurement, latest.data), prefs.unitSystem);
  return (
    <span className="text-sm tabular-nums">
      <ValueText words={valueWords(display.format(latest.data.value), display.bounds)} />
    </span>
  );
}
