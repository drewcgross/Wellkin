import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../cn.ts";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

export type FormFieldProps = Omit<ComponentProps<"input">, "id" | "aria-describedby"> & {
  label: TextDescriptor;
  /**
   * Shows the label inside the empty box, as its placeholder, rather than above it: for a lone
   * field whose purpose is plain, such as a search box. It still names the field.
   */
  labelInside?: boolean | undefined;
  /** The unit symbol shown after the value, from the units library (`kg`, `lb`, `%`). */
  unit?: string | undefined;
  /** Shown under the label and read first in the description: what to know before entering. */
  context?: ReactNode;
  hint?: TextDescriptor | undefined;
  /** Shown inline and linked to the input; see `fieldErrorsFromFailure`. */
  error?: TextDescriptor | undefined;
};

/**
 * A labelled text input with an optional unit suffix, hint and inline error. The hint and error
 * are the input's accessible description, and an error marks it invalid.
 */
export function FormField({
  label,
  labelInside = false,
  unit,
  context,
  hint,
  error,
  className,
  ...input
}: FormFieldProps) {
  const text = useText();
  const id = useId();
  const contextId = `${id}-context`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [context && contextId, hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className={labelInside ? "sr-only" : "font-semibold"}>
        {text(label)}
      </label>
      {context && (
        <p id={contextId} className="text-text-muted text-sm">
          {context}
        </p>
      )}
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          placeholder={labelInside ? text(label) : undefined}
          className={cn(
            "border-border-strong bg-surface text-text placeholder:text-text-muted min-h-11 w-full min-w-0 rounded-lg border px-3",
            "disabled:bg-bg disabled:text-text-muted disabled:cursor-not-allowed",
            error && "border-error border-2",
          )}
          {...input}
        />
        {unit !== undefined && <span className="text-text-muted shrink-0">{unit}</span>}
      </div>
      {hint && (
        <p id={hintId} className="text-text-muted text-sm">
          {text(hint)}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-error flex items-start gap-1 text-sm font-semibold">
          <ErrorIcon />
          {text(error)}
        </p>
      )}
    </div>
  );
}

function ErrorIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mt-0.5 size-4 shrink-0"
      fill="currentColor"
    >
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v5h-1.5v-5Zm0 6.5h1.5v1.5h-1.5V11Z" />
    </svg>
  );
}
