import type { TextDescriptor } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { type ReactNode, type Ref, useId, useRef } from "react";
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
  /** A control for the scale itself (e.g. removing it from the sheet), at the row's end. */
  action?: ReactNode;
  /** The value that takes focus when the row should: the chosen one, else the low end. */
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * A scale's values as a row of choices, a radio group: arrow keys move along it, choosing as they
 * go. The values share the field's width, wrapping only where a 44px value wouldn't fit. Each
 * end's meaning sits under it and describes it. Clear, between them, takes a chosen value back,
 * leaving the scale blank, as radios alone can't be unchosen.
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
  action,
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
      className="min-w-0"
    >
      {/* Floated, the legend shares a line with the context, as a field's label does. */}
      <legend className="float-left font-semibold">{text(label)}</legend>
      {context && (
        <p id={`${id}-context`} className="text-text-muted text-right text-sm leading-6">
          {context}
        </p>
      )}
      <div className="clear-both flex items-start gap-2 pt-1">
        <div className="min-w-0 flex-1">
          <div ref={row} className="grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-1">
            {choices.map((choice, index) => (
              <label key={choice} className="relative flex h-11 items-center justify-center">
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
          </div>
          {(low || high || chosen) && (
            <div className="text-text-muted mt-1 flex items-center justify-between gap-4 text-sm">
              <span id={`${id}-low`}>{low && text(low)}</span>
              {chosen && (
                <Button
                  variant="link"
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
              <span id={`${id}-high`} className="text-right">
                {high && text(high)}
              </span>
            </div>
          )}
        </div>
        {action}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="text-error mt-1 flex items-start gap-1 text-sm font-semibold"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {text(error)}
        </p>
      )}
    </fieldset>
  );
}
