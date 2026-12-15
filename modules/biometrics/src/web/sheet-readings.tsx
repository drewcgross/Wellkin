import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { quantityDisplay } from "@wellkin/core";
import { Button, type FieldErrors, Select, useText } from "@wellkin/core/web";
import { CircleAlert, Plus, X } from "lucide-react";
import { type ReactNode, type Ref, useId, useRef, useState } from "react";
import { asAssessed, measureName, type RecordedMeasure } from "./display.ts";
import { MeasureInput } from "./measure-input.tsx";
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
  measures: readonly RecordedMeasure[];
  prefs: Prefs;
  readings: DraftReadings;
  /** Whether measures can be added and removed, or the sheet's are fixed. */
  changeable: boolean;
  /** Each value's error, keyed by `valueField(measure)`. */
  errors: FieldErrors;
  /** An error about the measures as a whole, e.g. that no value is filled in. */
  error: FieldErrors[string];
  onChange: (readings: DraftReadings) => void;
}

/**
 * The recording sheet's measures: an input for each, with its latest reading as context, and,
 * when the sheet allows it, a way to remove each and to add any measure not yet in it.
 */
export function SheetReadings({
  measures,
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
  const available = measures.filter(({ id: measureId }) =>
    readings.every((reading) => reading.measure !== measureId),
  );
  const [picked, setPicked] = useState<string>("");
  const choice = available.find(({ id: measureId }) => measureId === picked) ?? available[0];
  const pickerRef = useRef<HTMLSelectElement>(null);
  // The measure just added, whose input takes focus once it renders.
  const focusNext = useRef<string | null>(null);
  const empty = readings.length === 0;

  const add = () => {
    if (!choice) return;
    focusNext.current = choice.id;
    setPicked("");
    onChange([...readings, { measure: choice.id, value: "" }]);
  };

  const remove = (measureId: RecordedMeasure["id"]) => {
    onChange(readings.filter((reading) => reading.measure !== measureId));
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
            const measure = measures.find(({ id: measureId }) => measureId === reading.measure);
            if (!measure) return null;
            return (
              <ReadingRow
                key={measure.id}
                inputRef={(input) => {
                  if (input && focusNext.current === measure.id) {
                    focusNext.current = null;
                    input.focus();
                  }
                }}
                measure={measure}
                prefs={prefs}
                value={reading.value}
                error={errors[valueField(measure.id)]}
                onRemove={changeable ? () => remove(measure.id) : null}
                onChange={(value) =>
                  onChange(
                    readings.map((other) =>
                      other.measure === measure.id ? { ...other, value } : other,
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
              {available.map((measure) => (
                <option key={measure.id} value={measure.id}>
                  {text(measureName(measure))}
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
  measure: RecordedMeasure;
  prefs: Prefs;
  value: string;
  error: FieldErrors[string];
  onChange: (value: string) => void;
  /** Removes the measure from the sheet; `null` when the sheet's measures are fixed. */
  onRemove: (() => void) | null;
  inputRef: Ref<HTMLInputElement>;
}

/** One measure's input, with its latest reading as context, and its Remove button. */
function ReadingRow({
  measure,
  prefs,
  value,
  error,
  onChange,
  onRemove,
  inputRef,
}: ReadingRowProps) {
  const text = useText();
  const context = useLatestText(measure, prefs);
  return (
    <li>
      <MeasureInput
        ref={inputRef}
        measure={measure}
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
                values: { measure: text(measureName(measure)) },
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
function useLatestText(measure: RecordedMeasure, prefs: Prefs): ReactNode {
  const text = useText();
  const valueWords = useValueWords();
  const takenOn = useTakenOn(prefs.timeZone);
  const latest = useQuery(latestReadingQuery(useClient(), measure.id));
  if (latest.data === undefined) return null;
  if (latest.data === null)
    return text({ key: "modules.biometrics.noReadings" } satisfies BiometricsText);
  const display = quantityDisplay(asAssessed(measure, latest.data), prefs.unitSystem);
  const { shown, spoken } = valueWords(display.format(latest.data.value), display.bounds);
  const date = takenOn(latest.data.takenAt);
  const sentence = (value: string) =>
    text({
      key: "modules.biometrics.sheet.latest",
      values: { value, date },
    } satisfies BiometricsText);
  return <ValueText words={{ shown: sentence(shown), spoken: sentence(spoken) }} />;
}
