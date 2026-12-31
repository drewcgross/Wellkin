import { Minus, Plus } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { FormField, type FormFieldProps, UnitPosition } from "../form-field/form-field.tsx";
import { useText } from "../text/text.tsx";
import { spokenTime } from "./spoken-time.ts";
import {
  formatTime,
  parseTime,
  sameTime,
  stepTime,
  TIME_STEP,
  TimeKind,
  type TimeValue,
} from "./time.ts";

// Enough for the longest time a field shows, `10:00–12:30`.
const TIME_CHARS = 11;

// Room beyond `TIME_CHARS`: pace always has it, and every time field on the narrowest phones.
const EXTRA_WIDTH = "var(--time-field-extra)";
const EXTRA_WIDTH_CLASSES = {
  pace: "[--time-field-extra:8px]",
  other: "[--time-field-extra:0px] max-[359px]:[--time-field-extra:8px]",
};

/**
 * Labels for a time field's minus and plus, naming what they change. Each entry takes `{step}`,
 * how much a press changes the time, in words ("15 seconds"); the field fills it in.
 */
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
  /** Called with the text left in the field when it isn't a time, and with `null` once it is. */
  onInvalidChange?: ((invalidText: string | null) => void) | undefined;
  /**
   * Text that isn't a time, kept by the form: the field starts with it, and its error, and takes
   * it again whenever the form changes it.
   */
  defaultInvalidText?: string | undefined;
  /** Shows minus and plus, `TIME_STEP` a press; `true` uses the plain labels. */
  steps?: TimeSteps | true | undefined;
  /** Only pace has a unit (`min/km`), shown outside the box unless `unitPosition` hides it. */
  unit?: string | undefined;
  /** The time in words, for screen readers; `spokenTime` unless the time is per something. */
  inWords?: ((value: TimeValue | null) => string) | undefined;
};

/** The draft of text kept over `value` though it isn't a time, if there is any. */
const draftOf = (value: TimeValue | null, invalidText: string | undefined): Draft | null =>
  invalidText === undefined ? null : { over: value, text: invalidText, invalidText };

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
  defaultInvalidText,
  steps,
  unit,
  unitPosition = UnitPosition.Outside,
  inWords,
  error,
  className,
  onBlur,
  onKeyDown,
  ...field
}: TimeFieldProps) {
  const text = useText();
  const words = (time: TimeValue | null) => inWords?.(time) ?? spokenTime(time, text);
  // Text typed over the value, until it is tidied. A value changed from outside, such as by
  // Undo, drops it, so it can't come back when the value it was typed over does.
  const [draft, setDraft] = useState<Draft | null>(draftOf(value, defaultInvalidText));
  const pending = draft !== null && sameTime(draft.over, value) ? draft : null;
  if (draft !== pending) setDraft(null);
  const [kept, setKept] = useState(defaultInvalidText);
  if (kept !== defaultInvalidText) {
    setKept(defaultInvalidText);
    // Changed by the form, not in answer to this field's own report.
    if ((defaultInvalidText ?? null) !== (pending?.invalidText ?? null)) {
      setDraft(draftOf(value, defaultInvalidText));
    }
  }
  const typed = pending?.text ?? formatTime(value, kind, text);
  const invalidText = pending?.invalidText ?? null;
  const [announced, setAnnounced] = useState("");

  // Text that isn't a time is reported in the event that finds it, together with whatever else
  // leaving the field changes: an effect would leave a moment when the form counts as saved.
  const reported = useRef(invalidText);
  function report(next: string | null) {
    if (reported.current === next) return;
    reported.current = next;
    onInvalidChange?.(next);
  }
  // What the form keeps is what it knows, whether or not it was reported here.
  useEffect(() => {
    reported.current = defaultInvalidText ?? null;
  }, [defaultInvalidText]);
  // A value from outside drops the text with no event here.
  useEffect(() => {
    if (invalidText === null) report(null);
  });

  function commit(next: TimeValue | null) {
    setDraft(null);
    if (!sameTime(next, value)) onChange(next);
    report(null);
  }

  function reject() {
    setDraft({ over: value, text: typed, invalidText: typed });
    report(typed);
  }

  function tidy() {
    const entry = parseTime(typed, kind);
    if (entry.kind === "not-a-time") reject();
    else commit(entry.kind === "time" ? entry.time : null);
  }

  function step(direction: 1 | -1) {
    const entry = parseTime(typed, kind);
    if (entry.kind === "not-a-time") return reject();
    const next = stepTime(entry.kind === "time" ? entry.time : null, direction);
    commit(next);
    setAnnounced(words(next));
  }

  const labels = steps === true ? { less: LESS, more: MORE } : steps;
  const stepWords = spokenTime(TIME_STEP, text);
  const stepLabel = (label: TextDescriptor) =>
    text({ ...label, values: { ...label.values, step: stepWords } });
  return (
    <FormField
      {...field}
      value={typed}
      onChange={(event) => setDraft({ over: value, text: event.target.value, invalidText })}
      onBlur={(event) => {
        tidy();
        onBlur?.(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") tidy();
        onKeyDown?.(event);
      }}
      error={invalidText === null ? error : INVALID}
      placeholder={text(EMPTY)}
      // Only a tidied time is read in words; text being typed is read as typed.
      valueInWords={pending === null ? words(value) : undefined}
      chars={TIME_CHARS}
      extraWidth={EXTRA_WIDTH}
      unit={kind === TimeKind.Pace ? unit : undefined}
      unitPosition={unitPosition}
      autoComplete="off"
      // Digits keep one width, so the box fits `10:00–12:30` in every look.
      className={cn(
        "tabular-nums",
        kind === TimeKind.Pace ? EXTRA_WIDTH_CLASSES.pace : EXTRA_WIDTH_CLASSES.other,
        className,
      )}
      action={
        labels && (
          <div className="ms-auto flex">
            <StepButton label={stepLabel(labels.less)} onPress={() => step(-1)}>
              <Minus aria-hidden className="size-5" />
            </StepButton>
            <StepButton label={stepLabel(labels.more)} onPress={() => step(1)}>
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

/** Text typed over `over`, the value then, and the text last found not to be a time. */
interface Draft {
  over: TimeValue | null;
  text: string;
  invalidText: string | null;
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
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onPress}
      className="text-text inline-flex size-11 items-center justify-center rounded-md"
    >
      {children}
    </button>
  );
}
