import { Minus, Plus } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { FormField, type FormFieldProps } from "../form-field/form-field.tsx";
import { useText } from "../text/text.tsx";
import { spokenTime } from "./spoken-time.ts";
import { formatTime, parseTime, sameTime, stepTime, TimeKind, type TimeValue } from "./time.ts";

// Enough for the longest time a field shows, `10:00–12:30`.
const TIME_CHARS = 11;

/** Labels for a time field's minus and plus, naming what they change. */
export interface TimeSteps {
  less: TextDescriptor;
  more: TextDescriptor;
}

export type TimeFieldProps = Omit<
  FormFieldProps,
  | "value"
  | "defaultValue"
  | "onChange"
  | "chars"
  | "width"
  | "unitPosition"
  | "labelInside"
  | "placeholder"
  | "action"
> & {
  /** What a bare number means, and whether the time shows as pace. */
  kind: TimeKind;
  /** The saved time, or `null` when empty. */
  value: TimeValue | null;
  /** Called with each tidied time: when the user leaves the field, presses Enter, or steps. */
  onChange: (value: TimeValue | null) => void;
  /** Called when the text left in the field becomes, or stops being, something that isn't a time. */
  onInvalidChange?: ((invalid: boolean) => void) | undefined;
  /** Shows minus and plus, 15 seconds each; `true` uses the plain labels. */
  steps?: TimeSteps | true | undefined;
  /** Only pace has a unit (`min/km`), shown outside the box. */
  unit?: string | undefined;
};

/**
 * One text field for a length of time or a range of them. It leaves the text alone while the
 * user types and tidies it on leaving or Enter (`90s` → `1:30`); text that isn't a time stays as
 * typed, with a message. Empty shows a muted `–`, never `0 min`.
 */
export function TimeField({
  kind,
  value,
  onChange,
  onInvalidChange,
  steps,
  unit,
  error,
  className,
  onBlur,
  onKeyDown,
  ...field
}: TimeFieldProps) {
  const text = useText();
  const [typed, setTyped] = useState(() => formatTime(value, kind));
  const [shown, setShown] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const [announced, setAnnounced] = useState("");
  // A value changed from outside, such as by Undo, replaces what is in the field.
  if (!sameTime(shown, value)) {
    setShown(value);
    setTyped(formatTime(value, kind));
    setInvalid(false);
  }

  function markInvalid(next: boolean) {
    if (next !== invalid) onInvalidChange?.(next);
    setInvalid(next);
  }

  function commit(next: TimeValue | null) {
    setShown(next);
    setTyped(formatTime(next, kind));
    markInvalid(false);
    if (!sameTime(next, value)) onChange(next);
  }

  function tidy() {
    const entry = parseTime(typed, kind);
    if (entry.kind === "not-a-time") markInvalid(true);
    else commit(entry.kind === "time" ? entry.time : null);
  }

  function step(direction: 1 | -1) {
    const entry = parseTime(typed, kind);
    if (entry.kind === "not-a-time") return markInvalid(true);
    const next = stepTime(entry.kind === "time" ? entry.time : null, direction);
    commit(next);
    setAnnounced(spokenTime(next, text));
  }

  const labels = steps === true ? { less: LESS, more: MORE } : steps;
  return (
    <FormField
      {...field}
      value={typed}
      onChange={(event) => setTyped(event.target.value)}
      onBlur={(event) => {
        tidy();
        onBlur?.(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") tidy();
        onKeyDown?.(event);
      }}
      error={invalid ? INVALID : error}
      placeholder={text(EMPTY)}
      chars={TIME_CHARS}
      unit={kind === TimeKind.Pace ? unit : undefined}
      unitPosition="outside"
      autoComplete="off"
      // The narrowest phones need a little more room for the same text.
      className={cn("max-[321px]:[--wk-field-extra:8px]", className)}
      action={
        labels && (
          <div className="ms-auto flex">
            <StepButton label={labels.less} onPress={() => step(-1)}>
              <Minus aria-hidden className="size-5" />
            </StepButton>
            <StepButton label={labels.more} onPress={() => step(1)}>
              <Plus aria-hidden className="size-5" />
            </StepButton>
            <span role="status" className="sr-only">
              {announced}
            </span>
          </div>
        )
      }
    />
  );
}

const EMPTY = { key: "core.time.empty" } as const;
const INVALID = { key: "core.time.invalid" } as const;
const LESS = { key: "core.time.less" } as const;
const MORE = { key: "core.time.more" } as const;

function StepButton({
  label,
  onPress,
  children,
}: {
  label: TextDescriptor;
  onPress: () => void;
  children: ReactNode;
}) {
  const text = useText();
  return (
    <button
      type="button"
      aria-label={text(label)}
      onClick={onPress}
      className="text-text inline-flex size-11 items-center justify-center rounded-md"
    >
      {children}
    </button>
  );
}
