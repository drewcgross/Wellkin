import { quantityDisplay, type TextDescriptor, type UnitSystem } from "@wellkin/core";
import { FormField, useText } from "@wellkin/core/web";
import type { Ref } from "react";
import { measureName, type RecordedMeasure } from "./display.ts";
import { valueInput } from "./reading-fields.ts";

export interface MeasureInputProps {
  measure: RecordedMeasure;
  unitSystem: UnitSystem;
  /** The value as typed, in the user's unit; blank means it isn't recorded. */
  value: string;
  error: TextDescriptor | undefined;
  /** Shown with the input and read first in its description: the latest reading. */
  context: string;
  onChange: (value: string) => void;
  /** The control that takes focus when the measure is added. */
  ref?: Ref<HTMLInputElement>;
}

/**
 * How the recording sheet takes one measure's value: a field in the user's unit, or a scale's
 * whole number with its ends' meanings. Never prefilled: the latest reading is context only.
 */
export function MeasureInput({
  measure,
  unitSystem,
  value,
  error,
  context,
  onChange,
  ref,
}: MeasureInputProps) {
  const text = useText();
  return (
    <FormField
      ref={ref}
      className="w-full max-w-60"
      label={measureName(measure)}
      context={context === "" ? undefined : context}
      {...valueInput(measure, quantityDisplay(measure, unitSystem), text)}
      autoComplete="off"
      value={value}
      error={error}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
