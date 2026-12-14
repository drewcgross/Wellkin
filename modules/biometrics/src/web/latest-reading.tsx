import { useQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, quantityDisplay } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type RecordedMeasure } from "./display.ts";
import { latestReadingQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface LatestProps {
  measure: RecordedMeasure;
  prefs: Prefs;
}

/** The detail's headline: the latest value, large, with "Latest, <date>" under it. */
export function LatestReading({ measure, prefs }: LatestProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const latest = useQuery(latestReadingQuery(useClient(), measure.id));
  // Loading and failure show nothing here: the page itself has loaded, and a failed read is
  // retried on the next refetch.
  if (latest.data === undefined) return null;
  if (latest.data === null) {
    return <p className="text-text-muted">{say({ key: "modules.biometrics.noReadings" })}</p>;
  }
  return (
    <div className="flex flex-col gap-1">
      <p className="text-4xl font-bold tabular-nums">
        {quantityDisplay(asAssessed(measure, latest.data), prefs.unitSystem).format(
          latest.data.value,
        )}
      </p>
      <DefinitionLabel label={definitionLabel(measure, latest.data)} />
      <p className="text-text-muted">
        {say({
          key: "modules.biometrics.latest",
          values: { date: formatDate(new Date(latest.data.takenAt), prefs.timeZone) },
        })}
      </p>
    </div>
  );
}

/** A measure list item's latest value and date; nothing before the first reading. */
export function LatestSummary({ measure, prefs }: LatestProps) {
  const latest = useQuery(latestReadingQuery(useClient(), measure.id));
  if (!latest.data) return null;
  return (
    // Full-contrast text: muted text is too faint on the active item's tint.
    <span className="text-text text-sm tabular-nums">
      {quantityDisplay(asAssessed(measure, latest.data), prefs.unitSystem).format(
        latest.data.value,
      )}
      {" · "}
      {formatDate(new Date(latest.data.takenAt), prefs.timeZone)}
    </span>
  );
}
