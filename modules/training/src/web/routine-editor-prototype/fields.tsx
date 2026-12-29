/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The editor's fields in the three looks the canvas draws (build-handoff.md,
// Field looks). Stands in for core's form field until it gains them; swap when it lands.
import { CircleAlert } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { type BareNumber, parseTime, speakTime, tidyTime } from "./time.ts";

export type Look = "outlined" | "line";

const BASE =
  "min-h-11 min-w-0 max-w-full bg-transparent px-1.5 text-text tabular-nums placeholder:text-text-muted";
const LOOKS: Record<Look, string> = {
  line: "rounded-none border-0 border-b border-border-strong hover:border-text focus:border-b-2 focus:border-focus focus:bg-focus/8 focus:outline-none aria-invalid:border-b-2 aria-invalid:border-error data-missing:border-b-2 data-missing:border-warning",
  outlined:
    "rounded-lg border border-border-strong bg-surface px-2.5 hover:border-text focus:outline-2 focus:outline-offset-2 focus:outline-focus aria-invalid:border-2 aria-invalid:border-error data-missing:border-2 data-missing:border-warning",
};

export const fieldClass = (look: Look) => `${BASE} ${LOOKS[look]}`;

/** Width by content: the longest value in characters, at least two. */
export const fieldWidth = (n: number, look: Look, extra = 0) =>
  `calc(${Math.max(2, n)}ch + ${(look === "outlined" ? 24 : 14) + extra}px)`;

/** A message under a field: an error (invalid) or a warning (missing). */
export function FieldMessage({
  id,
  tone,
  children,
}: {
  id: string;
  tone: "error" | "warning";
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      className={`mt-1 flex items-start gap-1 text-sm font-semibold ${tone === "error" ? "text-error" : "text-warning"}`}
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

export interface TextFieldProps {
  id: string;
  /** Read aloud; shown above unless hidden (a table cell, whose heading is its column's). */
  label: string;
  labelHidden?: boolean;
  /** A visible label's look: small above the field by default. */
  labelClassName?: string;
  /** Shown beside the field, outside it; the label names it. */
  unit?: string | undefined;
  look?: Look;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Characters to size for; the value's length when omitted. */
  chars?: number;
  extraWidth?: number;
  error?: string | undefined;
  missing?: string | undefined;
  placeholder?: string;
  align?: "left" | "center";
  className?: string;
  inputClassName?: string;
  inputMode?: "decimal" | "numeric" | "text";
  /** Fills its cell (a phone set list) instead of sizing to its content. */
  fill?: boolean;
  /** Read after the value, for what the value's characters don't say: a time in words. */
  spoken?: string | undefined;
}

export function TextField({
  id,
  label,
  labelHidden = true,
  labelClassName = "text-sm font-semibold",
  unit,
  look = "outlined",
  value,
  onChange,
  onBlur,
  chars,
  extraWidth = 0,
  error,
  missing,
  placeholder = "–",
  align = "left",
  className = "",
  inputClassName = "",
  inputMode,
  fill = false,
  spoken,
}: TextFieldProps) {
  const message = error ?? missing;
  const describedBy = [spoken ? `${id}-spoken` : "", message ? `${id}-message` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={`flex min-w-0 flex-col ${labelHidden ? "" : "gap-1"} ${className}`}>
      <label htmlFor={id} className={labelHidden ? "sr-only" : labelClassName}>
        {label}
      </label>
      <span className={`${fill ? "flex w-full" : "inline-flex"} max-w-full items-center gap-1.5`}>
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          className={`${fieldClass(look)} ${inputClassName}`}
          style={{
            width: fill ? "100%" : fieldWidth(chars ?? value.length, look, extraWidth),
            textAlign: align,
          }}
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          data-missing={missing ? true : undefined}
          aria-describedby={describedBy || undefined}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        {spoken && (
          <span id={`${id}-spoken`} className="sr-only">
            {spoken}
          </span>
        )}
        {unit && (
          <span aria-hidden className="whitespace-nowrap">
            {unit}
          </span>
        )}
      </span>
      {message && (
        <FieldMessage id={`${id}-message`} tone={error ? "error" : "warning"}>
          {message}
        </FieldMessage>
      )}
    </div>
  );
}

export const INVALID_TIME = "Enter a time like 1:30 or 2–3 min.";

/**
 * One field for a time or a range, tidied when the user leaves it or presses Enter. Text that is
 * not a time stays as typed and, once left, says how to write one.
 */
export function TimeField({
  bare = "split",
  value,
  onChange,
  chars = 11,
  ...props
}: Omit<TextFieldProps, "error" | "onBlur"> & { bare?: BareNumber; invalidShown?: boolean }) {
  const [left, setLeft] = useState(false);
  // A board that draws an invalid value shows its message from the start.
  useEffect(() => {
    if (parseTime(value, bare) === null) setLeft(true);
  }, []);
  const range = parseTime(value, bare);
  const invalid = left && range === null;
  // Screen readers hear words: "1:30" as "1 minute 30 seconds"; an empty field as "Not set".
  const spoken = range ? speakTime(range) : range === undefined ? "Not set" : undefined;
  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          setLeft(true);
          onChange(tidyTime(value, bare));
        }
      }}
    >
      <TextField
        {...props}
        chars={chars}
        value={value}
        onChange={(v) => {
          setLeft(false);
          onChange(v);
        }}
        onBlur={() => {
          setLeft(true);
          onChange(tidyTime(value, bare));
        }}
        error={invalid ? INVALID_TIME : undefined}
        spoken={spoken}
      />
    </div>
  );
}

export interface ChoiceProps<T extends string> {
  id: string;
  label: string;
  labelHidden?: boolean;
  look?: Look;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
  /** At 320: smaller text and padding (2px left, 16px right), so the longest option fits. */
  tight?: boolean;
}

/** A choice: core's select in the outlined look; underlined with a chevron in the line look. */
export function Choice<T extends string>({
  id,
  label,
  labelHidden = true,
  look = "outlined",
  value,
  options,
  onChange,
  className = "",
  tight = false,
}: ChoiceProps<T>) {
  const longest = Math.max(...options.map((o) => o.label.length));
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <label htmlFor={id} className={labelHidden ? "sr-only" : "font-semibold whitespace-nowrap"}>
        {label}
      </label>
      <span className="relative inline-flex max-w-full">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className={`${fieldClass(look)} cursor-pointer ${look === "line" ? (tight ? "appearance-none pr-4 pl-0.5 text-sm" : "appearance-none pr-6") : "pr-2"}`}
          style={{
            width: `calc(${longest}ch + ${look === "line" ? (tight ? 18 : 34) : 48}px)`,
          }}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {look === "line" && (
          <span
            aria-hidden
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${tight ? "right-0.5" : "right-1.5"} border-x-[5px] border-t-[5px] border-x-transparent border-t-current`}
          />
        )}
      </span>
    </div>
  );
}

/** A textarea that grows with its text. */
export function LongText({
  id,
  label,
  labelHidden = false,
  look = "outlined",
  value,
  onChange,
  placeholder = "Write the note",
  missing,
  hint,
  className = "",
  textClassName = "",
}: {
  id: string;
  label: string;
  labelHidden?: boolean;
  look?: Look;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  missing?: string | undefined;
  hint?: string;
  className?: string;
  textClassName?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={id} className={labelHidden ? "sr-only" : "text-sm font-semibold"}>
        {label}
      </label>
      <textarea
        id={id}
        rows={1}
        className={`${fieldClass(look)} [field-sizing:content] w-full resize-none pt-2.5 pb-2 leading-normal ${textClassName}`}
        value={value}
        placeholder={placeholder}
        data-missing={missing ? true : undefined}
        aria-describedby={missing ? `${id}-message` : hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {hint}
        </p>
      )}
      {missing && (
        <FieldMessage id={`${id}-message`} tone="warning">
          {missing}
        </FieldMessage>
      )}
    </div>
  );
}
