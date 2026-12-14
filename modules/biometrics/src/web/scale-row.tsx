import type { TextDescriptor } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { type Ref, useId, useRef } from "react";
import { useBiometricsText } from "./biometrics-text.ts";

export interface ScaleRowProps {
  label: TextDescriptor;
  /** The values to choose from, low end first. */
  choices: readonly number[];
  /** What the low and high ends mean, shown under them; `null` when an end has no label. */
  low: TextDescriptor | null;
  high: TextDescriptor | null;
  /** The value chosen, as text; blank when none is. */
  value: string;
  error: TextDescriptor | undefined;
  /** Shown under the label and read first in the row's description. */
  context: string | undefined;
  onChange: (value: string) => void;
  /** The value that takes focus when the row should: the chosen one, else the low end. */
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * A scale's values as a row of choices, a radio group: arrow keys move along it, choosing as they
 * go. Each end's meaning sits under it and describes it. Clear takes a chosen value back, leaving
 * the scale blank, as radios alone can't be unchosen.
 */
export function ScaleRow({
  label,
  choices,
  low,
  high,
  value,
  error,
  context,
  onChange,
  ref,
}: ScaleRowProps) {
  const text = useText();
  const say = useBiometricsText();
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const chosen = choices.some((choice) => String(choice) === value);
  const focusable = chosen ? value : String(choices[0]);
  const endId = (index: number) => {
    if (index === 0 && low) return `${id}-low`;
    if (index === choices.length - 1 && high) return `${id}-high`;
    return undefined;
  };
  const describedBy =
    [context && `${id}-context`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset
      role="radiogroup"
      aria-describedby={describedBy}
      aria-invalid={error ? true : undefined}
      className="flex flex-col gap-1"
    >
      <legend className="mb-1 font-semibold">{text(label)}</legend>
      {context && (
        <p id={`${id}-context`} className="text-text-muted text-sm">
          {context}
        </p>
      )}
      <div ref={row} className="flex flex-wrap gap-1">
        {choices.map((choice, index) => (
          <label key={choice} className="relative flex size-11 items-center justify-center">
            {/* The radio is the visible box, so the global focus ring outlines the whole value. */}
            <input
              ref={String(choice) === focusable ? ref : undefined}
              type="radio"
              name={id}
              value={choice}
              checked={String(choice) === value}
              aria-describedby={endId(index)}
              onChange={() => onChange(String(choice))}
              className={`peer bg-surface checked:bg-brand-surface absolute inset-0 cursor-pointer appearance-none rounded-lg ${
                error
                  ? "border-error border-2"
                  : "border-border-strong checked:border-brand-surface border"
              }`}
            />
            <span className="peer-checked:text-on-brand-surface pointer-events-none relative font-semibold tabular-nums">
              {choice}
            </span>
          </label>
        ))}
        {chosen && (
          <Button
            variant="link"
            className="ml-2"
            aria-label={say({
              key: "modules.biometrics.sheet.clearNamed",
              values: { measure: text(label) },
            })}
            onClick={() => {
              onChange("");
              // The button goes with the choice, so focus moves to the row, at its low end.
              row.current?.querySelector("input")?.focus();
            }}
          >
            {say({ key: "modules.biometrics.sheet.clear" })}
          </Button>
        )}
      </div>
      {(low || high) && (
        <div className="text-text-muted flex justify-between gap-4 text-sm">
          <span id={`${id}-low`}>{low && text(low)}</span>
          <span id={`${id}-high`} className="text-right">
            {high && text(high)}
          </span>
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
