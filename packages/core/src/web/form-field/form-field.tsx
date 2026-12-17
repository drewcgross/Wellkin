import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../cn.ts";
import type { ControlWidth } from "../settings/field-layout.tsx";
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
  /** Shown beside the label and read first in the description: what to know before entering. */
  context?: ReactNode;
  /** A control for the field itself (e.g. removing it from the form), level with the input. */
  action?: ReactNode;
  hint?: TextDescriptor | undefined;
  /** Shown inline and linked to the input; see `fieldErrorsFromFailure`. */
  error?: TextDescriptor | undefined;
  /** Sizes the input to what it holds; without one it fills its column. */
  width?: (typeof ControlWidth)[keyof typeof ControlWidth] | undefined;
};

/**
 * A labelled text input with an optional unit inside its end, hint and inline error. The hint and error
 * are the input's accessible description, and an error marks it invalid.
 */
export function FormField({
  label,
  labelInside = false,
  unit,
  context,
  action,
  hint,
  error,
  width,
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
      {/* A label inside the box leaves the row above it empty, unless there is context. */}
      <div
        className={
          labelInside && !context
            ? "contents"
            : "flex flex-wrap items-baseline justify-between gap-x-4"
        }
      >
        <label htmlFor={id} className={labelInside ? "sr-only" : "font-semibold"}>
          {text(label)}
        </label>
        {context && (
          <p id={contextId} className="text-text-muted ms-auto text-sm">
            {context}
          </p>
        )}
      </div>
      {/* The unit overlays the input's end; the input keeps room for it, so text never runs under. */}
      <div className={cn("grid", action && "grid-cols-[minmax(0,1fr)_auto] gap-x-2", width)}>
        <input
          id={id}
          type="text"
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          placeholder={labelInside ? text(label) : undefined}
          style={
            unit === undefined ? undefined : { paddingInlineEnd: `calc(${unit.length}ch + 1.5rem)` }
          }
          className={cn(
            "border-border-strong bg-surface text-text placeholder:text-text-muted col-start-1 row-start-1 min-h-11 w-full min-w-0 rounded-lg border px-3",
            "disabled:bg-bg disabled:text-text-muted disabled:cursor-not-allowed",
            // Read-only reads as fixed: the page background, not the editable surface.
            "read-only:bg-bg",
            error && "border-error border-2",
          )}
          {...input}
        />
        {unit !== undefined && (
          <span className="text-text-muted pointer-events-none col-start-1 row-start-1 me-3 self-center justify-self-end">
            {unit}
          </span>
        )}
        {action}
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
