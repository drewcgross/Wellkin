import { type ReactNode, useId } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

/**
 * Widths for a control sized to what it holds, rather than to the space around it. A control
 * with no width fills its column: free text, such as a name.
 */
export const ControlWidth = {
  /** A date, a year or a number. */
  Short: "w-44 max-w-full",
  /** A choice among short options, such as a date format or a day of the week. */
  Medium: "w-56 max-w-full",
  /** A choice among long options, such as a time zone with its offset. */
  Long: "w-80 max-w-full",
} as const;

/** Fields read together, two to a row on a wide screen, such as first and last name. */
export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>;
}

/**
 * Fields side by side, each at its own width, wrapping to the next line when they don't fit,
 * such as a date of birth and the age it gives.
 */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-start gap-x-4 gap-y-3">{children}</div>;
}

/** What a field's control needs to be named by its label and described by its hint. */
export interface FieldControl {
  id: string;
  "aria-describedby": string | undefined;
}

export interface FieldProps {
  label: TextDescriptor;
  /** Shown under the control and read as its description. */
  hint?: TextDescriptor | undefined;
  /** Renders the control, such as a `Select`, with the ids that tie it to its label and hint. */
  children: (control: FieldControl) => ReactNode;
}

/**
 * A labelled control other than a text input (`FormField` lays out those the same way): the
 * label above, close to its control, then the hint.
 */
export function Field({ label, hint, children }: FieldProps) {
  const text = useText();
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="font-semibold">
        {text(label)}
      </label>
      {children({ id, "aria-describedby": hint ? hintId : undefined })}
      {hint && (
        <p id={hintId} className="text-text-muted text-sm">
          {text(hint)}
        </p>
      )}
    </div>
  );
}
