import { quantityDisplay } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type Measure, measureName } from "./display.ts";
import type { Recording } from "./recordings-query.ts";
import type { Prefs } from "./biometrics-text.ts";

interface RecordingRowProps {
  recording: Recording;
  measures: ReadonlyMap<string, Measure>;
  prefs: Prefs;
  /** When it was collected, muted at the row's far end. */
  when: ReactNode;
  /** An action on the recording, after `when`. */
  action?: ReactNode;
}

/**
 * One recording as a list row spanning its container: each reading leads with its measure, then
 * its value in the user's unit; when it was collected sits muted at the far end. On a narrow
 * screen the readings wrap and the time drops below them, still at the end.
 */
export function RecordingRow({ recording, measures, prefs, when, action }: RecordingRowProps) {
  const text = useText();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
      <span className="flex min-w-48 flex-1 flex-wrap items-baseline gap-x-8 gap-y-1">
        {recording.readings.map((reading) => {
          const measure = measures.get(reading.measure);
          if (!measure) return null;
          return (
            <span key={reading.id} className="flex min-w-0 flex-wrap items-baseline gap-x-3">
              <span className="text-text-strong font-bold break-words sm:min-w-52">
                {text(measureName(measure))}
              </span>
              <span className="text-text-strong font-semibold tabular-nums">
                {quantityDisplay(asAssessed(measure, reading), prefs.unitSystem).format(
                  reading.value,
                )}
              </span>
              <DefinitionLabel label={definitionLabel(measure, reading)} />
            </span>
          );
        })}
      </span>
      <span className="text-text-muted ms-auto text-sm tabular-nums">{when}</span>
      {action}
    </div>
  );
}
