import { quantityDisplay, type TextDescriptor, type UnitSystem } from "@wellkin/core";
import { FormField, useText } from "@wellkin/core/web";
import type { ReactNode, Ref } from "react";
import { measureName, type RecordedMeasure, scaleOf } from "./display.ts";
import { valueInput } from "./reading-fields.ts";
import { scaleChoices } from "./scale-choice.ts";
import { ScaleRow } from "./scale-row.tsx";

export interface MeasureInputProps {
  measure: RecordedMeasure;
  unitSystem: UnitSystem;
  /** The value as typed, in the user's unit; blank means it isn't recorded. */
  value: string;
  error: TextDescriptor | undefined;
  /** Shown with the input and read first in its description: the latest reading. */
  context: string;
  onChange: (value: string) => void;
  /** A control for the measure itself (e.g. removing it from the sheet), level with the input. */
  action?: ReactNode;
  /** The control that takes focus when the measure is added. */
  ref?: Ref<HTMLInputElement>;
}

/**
 * How the recording sheet takes one measure's value: a field in the user's unit; a scale of at
 * most 11 steps as a row of its values, its ends' meanings under them; a wider scale's whole number
 * in a field with its ends' meanings as the hint. Never prefilled: the latest reading is context only.
 */
export function MeasureInput({
  measure,
  unitSystem,
  value,
  error,
  context,
  onChange,
  action,
  ref,
}: MeasureInputProps) {
  const text = useText();
  const scale = scaleOf(measure);
  const choices = scale && scaleChoices(scale);
  if (scale && choices) {
    return (
      <ScaleRow
        ref={ref}
        label={measureName(measure)}
        choices={choices}
        low={scale.low}
        high={scale.high}
        value={value}
        error={error}
        context={context === "" ? undefined : context}
        onChange={onChange}
        action={action}
      />
    );
  }
  return (
    <FormField
      ref={ref}
      className="w-full"
      label={measureName(measure)}
      context={context === "" ? undefined : context}
      {...valueInput(measure, quantityDisplay(measure, unitSystem), text)}
      action={action}
      autoComplete="off"
      value={value}
      error={error}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
