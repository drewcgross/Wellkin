import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay } from "@wellkin/core";
import { Button, type FieldErrors, Select, useText } from "@wellkin/core/web";
import { CircleAlert, Plus, X } from "lucide-react";
import { type ReactNode, type Ref, useId, useRef, useState } from "react";
import { asAssessed, measurementName, type RecordedMeasurement } from "./display.ts";
import { MeasurementInput } from "./measurement-input.tsx";
import { useValueWords, ValueText } from "./value-text.tsx";
import { latestReadingQuery } from "./readings-query.ts";
import { type Draft, valueField } from "./recording-draft.ts";
import {
  type BiometricsText,
  type Prefs,
  useBiometricsText,
  useTakenOn,
} from "./biometrics-text.ts";

type DraftReadings = Draft["readings"];

export interface SheetReadingsProps {
  measurements: readonly RecordedMeasurement[];
  prefs: Prefs;
  readings: DraftReadings;
  /** Whether measurements can be added and removed, or the sheet's are fixed. */
  changeable: boolean;
  /** Each value's error, keyed by `valueField(measurement)`. */
  errors: FieldErrors;
  /** An error about the measurements as a whole, e.g. that no value is filled in. */
  error: FieldErrors[string];
  onChange: (readings: DraftReadings) => void;
}

/**
 * The recording sheet's measurements: an input for each, with its latest reading as context, and,
 * when the sheet allows it, a way to remove each and to add any measurement not yet in it.
 */
export function SheetReadings({
  measurements,
  prefs,
  readings,
  changeable,
  errors,
  error,
  onChange,
}: SheetReadingsProps) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  const available = measurements.filter(({ id: measurementId }) =>
    readings.every((reading) => reading.measurement !== measurementId),
  );
  const [picked, setPicked] = useState<string>("");
  const choice =
    available.find(({ id: measurementId }) => measurementId === picked) ?? available[0];
  const pickerRef = useRef<HTMLSelectElement>(null);
  // The measurement just added, whose input takes focus once it renders.
  const focusNext = useRef<string | null>(null);
  const empty = readings.length === 0;

  const add = () => {
    if (!choice) return;
    focusNext.current = choice.id;
    setPicked("");
    onChange([...readings, { measurement: choice.id, value: "" }]);
  };

  const remove = (measurementId: RecordedMeasurement["id"]) => {
    onChange(readings.filter((reading) => reading.measurement !== measurementId));
    pickerRef.current?.focus();
  };

  return (
    <fieldset
      aria-describedby={[empty && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ")}
      className="flex flex-col gap-4"
    >
      <legend className="sr-only">{say({ key: "modules.biometrics.sheet.measurements" })}</legend>
      {empty && (
        <p id={`${id}-hint`} className="text-text-muted">
          {say({ key: "modules.biometrics.sheet.empty" })}
        </p>
      )}
      {!empty && (
        <ul className="flex flex-col gap-6">
          {readings.map((reading) => {
            const measurement = measurements.find(
              ({ id: measurementId }) => measurementId === reading.measurement,
            );
            if (!measurement) return null;
            return (
              <ReadingRow
                key={measurement.id}
                inputRef={(input) => {
                  if (input && focusNext.current === measurement.id) {
                    focusNext.current = null;
                    input.focus();
                  }
                }}
                measurement={measurement}
                prefs={prefs}
                value={reading.value}
                error={errors[valueField(measurement.id)]}
                onRemove={changeable ? () => remove(measurement.id) : null}
                onChange={(value) =>
                  onChange(
                    readings.map((other) =>
                      other.measurement === measurement.id ? { ...other, value } : other,
                    ),
                  )
                }
              />
            );
          })}
        </ul>
      )}
      {changeable && available.length > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-add`} className="font-semibold">
              {say({ key: "modules.biometrics.addMeasurement" })}
            </label>
            <Select
              id={`${id}-add`}
              ref={pickerRef}
              className="w-48"
              value={choice?.id ?? ""}
              onChange={(event) => setPicked(event.target.value)}
            >
              {available.map((measurement) => (
                <option key={measurement.id} value={measurement.id}>
                  {text(measurementName(measurement))}
                </option>
              ))}
            </Select>
          </div>
          <Button variant="secondary" onClick={add}>
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.biometrics.recording.add" })}
          </Button>
        </div>
      )}
      {error && (
        <p id={`${id}-error`} className="text-error flex items-start gap-1 text-sm font-semibold">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {text(error)}
        </p>
      )}
    </fieldset>
  );
}

interface ReadingRowProps {
  measurement: RecordedMeasurement;
  prefs: Prefs;
  value: string;
  error: FieldErrors[string];
  onChange: (value: string) => void;
  /** Removes the measurement from the sheet; `null` when the sheet's measurements are fixed. */
  onRemove: (() => void) | null;
  inputRef: Ref<HTMLInputElement>;
}

/** One measurement's input, with its latest reading as context, and its Remove button. */
function ReadingRow({
  measurement,
  prefs,
  value,
  error,
  onChange,
  onRemove,
  inputRef,
}: ReadingRowProps) {
  const text = useText();
  const context = useLatestText(measurement, prefs);
  return (
    <li>
      <MeasurementInput
        ref={inputRef}
        measurement={measurement}
        unitSystem={prefs.unitSystem}
        value={value}
        error={error}
        context={context}
        onChange={onChange}
        action={
          onRemove && (
            <Button
              variant="secondary"
              className="shrink-0 px-0"
              aria-label={text({
                key: "modules.biometrics.recording.remove",
                values: { measurement: text(measurementName(measurement)) },
              } satisfies BiometricsText)}
              onClick={onRemove}
            >
              <X aria-hidden className="size-5" />
            </Button>
          )
        }
      />
    </li>
  );
}

/**
 * The measurement's latest reading as context, "Last: 81.6 kg · Feb 27", or "No readings
 * yet"; a scale's value shown "3 / 10" and read "3 out of 10". Nothing while it loads or if it
 * can't be read, as the sheet works without it.
 */
function useLatestText(measurement: RecordedMeasurement, prefs: Prefs): ReactNode {
  const text = useText();
  const valueWords = useValueWords();
  const takenOn = useTakenOn(prefs.timeZone);
  const latest = useQuery(latestReadingQuery(useClient(), measurement.id));
  if (latest.data === undefined) return null;
  if (latest.data === null)
    return text({ key: "modules.biometrics.noReadings" } satisfies BiometricsText);
  const display = quantityDisplay(asAssessed(measurement, latest.data), prefs.unitSystem);
  const { shown, spoken } = valueWords(display.format(latest.data.value), display.bounds);
  const date = takenOn(latest.data.takenAt);
  const sentence = (value: string) =>
    text({
      key: "modules.biometrics.sheet.latest",
      values: { value, date },
    } satisfies BiometricsText);
  return <ValueText words={{ shown: sentence(shown), spoken: sentence(spoken) }} />;
}
