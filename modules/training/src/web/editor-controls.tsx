import type { TextDescriptor } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { type ReactNode, useId } from "react";

// The exercise editor's own controls, beside Core's FormField and Select: a group of choices,
// one choice in it, and a multi-line field. Hints and errors are their accessible description.

/** An inline error under its field, linked to it by `id`. */
export function FieldError({ id, error }: { id: string; error: TextDescriptor | undefined }) {
  const text = useText();
  if (error === undefined) return null;
  return (
    <p id={id} className="text-error flex items-start gap-1 text-sm font-semibold">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {text(error)}
    </p>
  );
}

interface ChoiceGroupProps {
  legend: string;
  hint?: string | undefined;
  error?: TextDescriptor | undefined;
  className?: string;
  children: ReactNode;
}

/** A labelled group of radios or checkboxes with an optional hint and an inline error. */
export function ChoiceGroup({ legend, hint, error, className, children }: ChoiceGroupProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <fieldset aria-describedby={describedBy || undefined} className="flex min-w-0 flex-col gap-1">
      <legend className="mb-1 font-semibold">{legend}</legend>
      {hint && (
        <p id={`${id}-hint`} className="text-text-muted mb-1 text-sm">
          {hint}
        </p>
      )}
      <div className={`flex flex-col ${className ?? ""}`}>{children}</div>
      <FieldError id={`${id}-error`} error={error} />
    </fieldset>
  );
}

interface ChoiceProps {
  type: "radio" | "checkbox";
  /** A radio's group name. */
  name?: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** One radio or checkbox with its label, at a comfortable target size. */
export function Choice({ type, name, label, checked, onChange }: ChoiceProps) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input
        type={type}
        name={name}
        className="accent-primary size-4 shrink-0"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

interface TextAreaFieldProps {
  label: string;
  hint?: string | undefined;
  error: TextDescriptor | undefined;
  value: string;
  rows?: number;
  onChange: (value: string) => void;
}

/** A labelled multi-line field. */
export function TextAreaField({
  label,
  hint,
  error,
  value,
  rows = 3,
  onChange,
}: TextAreaFieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`border-border-strong bg-surface text-text rounded-lg border px-3 py-2 ${error ? "border-error border-2" : ""}`}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
