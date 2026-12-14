import { type DescriptorOf, quantityDisplay, type UnitSystem } from "@wellkin/core";
import { Button, type FieldErrors, FormField, useText } from "@wellkin/core/web";
import { CircleAlert, Plus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureName } from "./display.ts";
import { valueInput } from "./reading-fields.ts";
import { type Draft, valueField } from "./recording-draft.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type DraftReadings = Draft["readings"];

export interface ReadingInputsProps {
  measures: readonly Measure[];
  unitSystem: UnitSystem;
  readings: DraftReadings;
  /** Each value's error, keyed by `valueField(measure)`. */
  errors: FieldErrors;
  /** An error about the measures as a whole, e.g. that no value is filled in. */
  error: FieldErrors[string];
  onChange: (readings: DraftReadings) => void;
}

/**
 * The recording form's measures: a value field for each measure added, in the user's unit, each
 * removable, and a picker to add any measure not yet in the form.
 */
export function ReadingInputs({
  measures,
  unitSystem,
  readings,
  errors,
  error,
  onChange,
}: ReadingInputsProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  const nameOf = (measure: Measure) => text(measureName(measure));
  const available = measures.filter(({ id: measureId }) =>
    readings.every((reading) => reading.measure !== measureId),
  );
  const [picked, setPicked] = useState<string>("");
  const choice = available.find(({ id: measureId }) => measureId === picked) ?? available[0];
  const pickerRef = useRef<HTMLSelectElement>(null);
  // The measure just added, whose value field takes focus once it renders.
  const focusNext = useRef<string | null>(null);

  const add = () => {
    if (!choice) return;
    focusNext.current = choice.id;
    setPicked("");
    onChange([...readings, { measure: choice.id, value: "" }]);
  };

  const remove = (measureId: Measure["id"]) => {
    onChange(readings.filter((reading) => reading.measure !== measureId));
    pickerRef.current?.focus();
  };

  return (
    <fieldset
      aria-describedby={[`${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ")}
      className="flex flex-col gap-4"
    >
      <legend className="mb-1 text-lg font-semibold">
        {say({ key: "modules.biometrics.recording.measures" })}
      </legend>
      <p id={`${id}-hint`} className="text-text-muted text-sm">
        {say({
          key:
            readings.length === 0
              ? "modules.biometrics.recording.empty"
              : "modules.biometrics.recording.hint",
        })}
      </p>
      {readings.length > 0 && (
        <ul className="flex flex-col gap-3">
          {readings.map((reading) => {
            const measure = measures.find(({ id: measureId }) => measureId === reading.measure);
            if (!measure) return null;
            const display = quantityDisplay(measure, unitSystem);
            return (
              <li key={measure.id} className="flex items-start gap-3">
                <FormField
                  ref={(input) => {
                    if (input && focusNext.current === measure.id) {
                      focusNext.current = null;
                      input.focus();
                    }
                  }}
                  className="w-48"
                  label={measureName(measure)}
                  {...valueInput(measure, display, text)}
                  autoComplete="off"
                  value={reading.value}
                  error={errors[valueField(measure.id)]}
                  onChange={(event) =>
                    onChange(
                      readings.map((other) =>
                        other.measure === measure.id
                          ? { ...other, value: event.target.value }
                          : other,
                      ),
                    )
                  }
                />
                <Button
                  variant="secondary"
                  className="mt-7 px-0"
                  aria-label={say({
                    key: "modules.biometrics.recording.remove",
                    values: { measure: nameOf(measure) },
                  })}
                  onClick={() => remove(measure.id)}
                >
                  <X aria-hidden className="size-5" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {available.length > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-add`} className="font-semibold">
              {say({ key: "modules.biometrics.recording.addMeasure" })}
            </label>
            <select
              id={`${id}-add`}
              ref={pickerRef}
              className="border-border-strong bg-surface text-text min-h-11 w-48 rounded-lg border px-3"
              value={choice?.id ?? ""}
              onChange={(event) => setPicked(event.target.value)}
            >
              {available.map((measure) => (
                <option key={measure.id} value={measure.id}>
                  {nameOf(measure)}
                </option>
              ))}
            </select>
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
