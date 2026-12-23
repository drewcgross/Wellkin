/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's two inline input looks, one component. Underlined: values in a
// table, a supporting step's duration, and the series' round count and recovery. Outlined: an
// exercise's own prescription controls. Each keeps what's typed until Enter or leaving the field,
// reads it, and shows the value back in its readable form, or says what to type instead.
import { CircleAlert, Minus, Plus } from "lucide-react";
import { type ReactNode, useId, useState } from "react";

export type Look = "underline" | "outline";

const LOOK: Record<Look, Record<"light" | "dark", string>> = {
  underline: {
    light:
      "border-b border-border-strong hover:border-text focus:border-b-2 focus:border-primary rounded-none px-1",
    dark: "border-b border-on-brand-surface/50 hover:border-on-brand-surface focus:border-b-2 focus:border-selected rounded-none px-1",
  },
  outline: {
    light:
      "rounded-lg border border-border-strong bg-surface hover:border-text focus:border-primary focus:ring-1 focus:ring-primary px-2",
    dark: "rounded-lg border border-on-brand-surface/50 hover:border-on-brand-surface focus:border-selected focus:ring-1 focus:ring-selected px-2",
  },
};

export interface ValueInputProps {
  /** The value as read, shown when not being typed in. */
  value: string;
  /** Read what was typed: an error message, or null once taken. */
  onCommit: (raw: string) => string | null;
  label: string;
  look: Look;
  dark?: boolean | undefined;
  width?: string | undefined;
  placeholder?: string | undefined;
  /** Beside the value, after it: "reps", "kg". Part of the label for assistive technology too. */
  unit?: string | undefined;
  large?: boolean | undefined;
  align?: "left" | "center" | undefined;
  inputMode?: "numeric" | "text" | undefined;
}

export function ValueInput({
  value,
  onCommit,
  label,
  look,
  dark = false,
  width = "w-20",
  placeholder = "–",
  unit,
  large = false,
  align = "center",
  inputMode = "text",
}: ValueInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const commit = () => {
    if (draft === null) return;
    const problem = onCommit(draft);
    setError(problem);
    if (!problem) setDraft(null);
  };
  return (
    <span className="inline-flex flex-col">
      <span className="inline-flex items-baseline gap-1.5">
        <input
          aria-label={unit ? `${label} (${unit})` : label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          inputMode={inputMode}
          value={draft ?? value}
          placeholder={placeholder}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
            if (event.key === "Escape" && draft !== null) {
              event.stopPropagation();
              setDraft(null);
              setError(null);
            }
          }}
          className={`min-h-11 bg-transparent tabular-nums outline-none ${align === "center" ? "text-center" : ""} ${large ? "text-5xl leading-tight font-bold" : "font-semibold"} ${dark ? "text-on-brand-surface placeholder:text-on-brand-surface" : "text-text-strong placeholder:text-text-muted"} ${LOOK[look][dark ? "dark" : "light"]} ${error ? (dark ? "border-on-brand-surface border-b-2 border-dashed" : "border-error") : ""} ${width}`}
        />
        {unit && (
          <span
            className={`text-sm ${dark ? "text-on-brand-surface" : "text-text-muted"}`}
            aria-hidden
          >
            {unit}
          </span>
        )}
      </span>
      {error && (
        <span
          id={errorId}
          className={`flex max-w-56 items-start gap-1 pt-1 text-sm ${dark ? "text-on-brand-surface font-semibold" : "text-error"}`}
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </span>
      )}
    </span>
  );
}

/** − and + beside a value: shortcuts only; the value itself is typed in. */
export function Stepper({
  what,
  onStep,
  dark = false,
  children,
}: {
  what: string;
  onStep: (by: -1 | 1) => void;
  dark?: boolean | undefined;
  children: ReactNode;
}) {
  const button = `flex size-11 shrink-0 items-center justify-center rounded-full ${dark ? "text-on-brand-surface hover:bg-on-brand-surface/15" : "text-text-muted hover:bg-accent-surface"}`;
  return (
    <span className="inline-flex items-end gap-1">
      {children}
      <button
        type="button"
        className={button}
        aria-label={`Less ${what}`}
        onClick={() => onStep(-1)}
      >
        <Minus aria-hidden className="size-5" />
      </button>
      <button
        type="button"
        className={button}
        aria-label={`More ${what}`}
        onClick={() => onStep(1)}
      >
        <Plus aria-hidden className="size-5" />
      </button>
    </span>
  );
}

/** A quiet text action: "+ Add set", "Edit sets". */
export function Quiet({
  children,
  onClick,
  dark = false,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  dark?: boolean | undefined;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`min-h-11 text-left text-sm font-semibold hover:underline ${dark ? "text-selected" : "text-primary"}`}
    >
      {children}
    </button>
  );
}

/** Guidance written in place: plain text until hovered or focused, then a field. */
export function QuietText({
  value,
  label,
  onChange,
  dark = false,
  autoFocus = false,
  placeholder,
}: {
  value: string;
  label: string;
  onChange: (v: string) => void;
  dark?: boolean | undefined;
  autoFocus?: boolean;
  placeholder?: string | undefined;
}) {
  return (
    <textarea
      rows={1}
      aria-label={label}
      autoFocus={autoFocus}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={`-mx-2 field-sizing-content min-h-11 w-full resize-none rounded-lg border border-transparent bg-transparent px-2 py-2.5 text-sm outline-none ${dark ? "text-on-brand-surface placeholder:text-on-brand-surface hover:border-on-brand-surface/40 focus:border-selected" : "text-text-muted placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:text-text"}`}
    />
  );
}
