import { quantityDisplay } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type Measurement, measurementName } from "./display.ts";
import type { Recording } from "./recordings-query.ts";
import type { Prefs } from "./biometrics-text.ts";
import { useValueWords, ValueText } from "./value-text.tsx";

interface RecordingRowProps {
  recording: Recording;
  measurements: ReadonlyMap<string, Measurement>;
  prefs: Prefs;
  /** When it was collected, muted after the first measurement. */
  when: ReactNode;
  /** An action on the recording, after the values. */
  action?: ReactNode;
}

/**
 * One recording as a list row spanning its container, a line per reading: its measurement leads, when
 * it was collected follows muted (once, on the first line), and its value in the user's unit sits
 * at the far end. In a narrow container the time drops below the measurement; the value stays right.
 */
export function RecordingRow({ recording, measurements, prefs, when, action }: RecordingRowProps) {
  const text = useText();
  const valueWords = useValueWords();
  const words = (measurement: Measurement, reading: Recording["readings"][number]) => {
    const display = quantityDisplay(asAssessed(measurement, reading), prefs.unitSystem);
    return valueWords(display.format(reading.value), display.bounds);
  };
  const readings = recording.readings.flatMap((reading) => {
    const measurement = measurements.get(reading.measurement);
    return measurement ? [{ reading, measurement }] : [];
  });
  return (
    <div className="@container flex flex-wrap items-center gap-x-6 gap-y-1">
      <div className="flex min-w-48 flex-1 flex-col gap-y-1">
        {readings.map(({ reading, measurement }, index) => (
          <div key={reading.id} className="flex items-baseline justify-between gap-x-6">
            <span className="flex min-w-0 flex-col @lg:flex-row @lg:items-baseline @lg:gap-x-6">
              <span className="text-text-strong font-bold break-words @lg:w-52 @lg:shrink-0">
                {text(measurementName(measurement))}
              </span>
              {index === 0 && (
                <span className="text-text-muted group-hover:text-text text-sm tabular-nums">
                  {when}
                </span>
              )}
            </span>
            <span className="flex flex-wrap items-baseline justify-end gap-x-2 text-right">
              <DefinitionLabel label={definitionLabel(measurement, reading)} />
              <span className="text-text-strong font-bold whitespace-nowrap tabular-nums">
                <ValueText words={words(measurement, reading)} />
              </span>
            </span>
          </div>
        ))}
      </div>
      {action && <div className="ms-auto">{action}</div>}
    </div>
  );
}
