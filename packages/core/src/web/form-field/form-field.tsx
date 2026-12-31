import type { ComponentProps, ReactNode } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";
import type { ControlWidth } from "./control-width.ts";
import { contentWidth, FieldLook, fieldBoxClassName } from "./field-look.ts";
import { UnderLine, useIsInLine } from "./field-line.tsx";
import { FieldMessageList, type FieldMessages, useFieldMessages } from "./field-message.tsx";

/** Where a field's unit is shown. */
export const UnitPosition = {
  /** Inside the box's end. */
  Inside: "inside",
  /** After the box, where the label carries it for screen readers ("Load (kg)"). */
  Outside: "outside",
  /** Not shown, where the label already names it. */
  None: "none",
} as const;

export type UnitPosition = (typeof UnitPosition)[keyof typeof UnitPosition];

export type FormFieldProps = Omit<ComponentProps<"input">, "id" | "aria-describedby"> &
  FieldMessages & {
    label: TextDescriptor;
    /**
     * Shows the label inside the empty box, as its placeholder, rather than above it: for a lone
     * field whose purpose is plain, such as a search box. It still names the field.
     */
    labelInside?: boolean | undefined;
    /** Hides the label but still reads it aloud: for a table cell, whose column heading shows it. */
    labelHidden?: boolean | undefined;
    /** How the box is drawn; outlined unless the field sits in a table or a line of content. */
    look?: FieldLook | undefined;
    /** The unit symbol shown after the value, from the units library (`kg`, `lb`, `%`). */
    unit?: string | undefined;
    /**
     * Inside the box's end (the default); outside, after the box, where the label carries it for
     * screen readers ("Load (kg)"); or not shown, where the label already names it.
     */
    unitPosition?: UnitPosition | undefined;
    /**
     * Whether a unit outside the box is read after the label. Turn it off where the label already
     * says it: "Reps", not "Reps (reps)".
     */
    unitInLabel?: boolean | undefined;
    /** Shown beside the label and read first in the description: what to know before entering. */
    context?: ReactNode;
    /** A control for the field itself (e.g. removing it from the form), level with the input. */
    action?: ReactNode;
    /** Sizes the input to what it holds; without one it fills its column. */
    width?: ControlWidth | undefined;
    /** Sizes the box to its longest value, in characters, instead of `width`. */
    chars?: number | undefined;
    /** Added to the width `chars` gives, as a CSS length: room a value's form needs beyond it. */
    extraWidth?: string | undefined;
    /**
     * The value in words, read first in the description, where screen readers would read its
     * written form wrongly: `1:30` as a clock time, not "1 minute 30 seconds".
     */
    valueInWords?: string | undefined;
  };

/**
 * A labelled text input with an optional unit, hint and inline error or missing message. The
 * hint and message are the input's accessible description; an error marks it invalid. In a
 * `FieldLine` they go under the line; in a table they wrap in the column, never widening it.
 */
export function FormField({
  label,
  labelInside = false,
  labelHidden = false,
  look = FieldLook.Outlined,
  unit,
  unitPosition = UnitPosition.Inside,
  unitInLabel = true,
  context,
  action,
  hint,
  error,
  missing,
  width,
  chars,
  extraWidth,
  valueInWords,
  className,
  style,
  ...input
}: FormFieldProps) {
  const text = useText();
  const isInLine = useIsInLine();
  const hasWords = !!valueInWords;
  const { ids, flag, controlProps } = useFieldMessages(
    { hint, error, missing },
    { hasContext: !!context, hasWords },
  );
  const unitInside = unitPosition === UnitPosition.Inside ? unit : undefined;
  const unitOutside = unitPosition === UnitPosition.Outside ? unit : undefined;
  const labelShown = !labelInside && !labelHidden;
  // Without `chars` the box fills its column; with it, the box is as wide as its longest value.
  const fillsColumn = chars === undefined;

  const hasMessages = !!(hint ?? error ?? missing);
  const messages = <FieldMessageList hint={hint} error={error} missing={missing} ids={ids} />;

  const field = (
    <div className={cn("flex flex-col gap-1", className)}>
      {/* A label not shown above the box leaves the row empty, unless there is context. */}
      <div
        className={
          !labelShown && !context
            ? "contents"
            : "flex flex-wrap items-baseline justify-between gap-x-4"
        }
      >
        <label htmlFor={ids.field} className={labelShown ? "font-semibold" : "sr-only"}>
          {unitOutside !== undefined && unitInLabel ? (
            <>
              <span aria-hidden="true">{text(label)}</span>
              <span className="sr-only">
                {text({
                  key: "core.formField.labelWithUnit",
                  values: { label: text(label), unit: unitOutside },
                })}
              </span>
            </>
          ) : (
            text(label)
          )}
        </label>
        {context && (
          <p id={ids.context} className="text-text-muted ms-auto text-sm">
            {context}
          </p>
        )}
      </div>
      <div className={cn("flex items-stretch gap-x-2", !fillsColumn && "max-w-full", width)}>
        <div className={cn("flex min-w-0 items-center gap-x-1.5", fillsColumn && "flex-1")}>
          {/* The unit overlays the input's end; the input keeps room for it, so text never runs under. */}
          <div className={cn("grid min-w-0 self-stretch", fillsColumn && "flex-1")}>
            <input
              {...controlProps}
              type="text"
              placeholder={labelInside ? text(label) : undefined}
              style={{
                ...(unitInside === undefined
                  ? undefined
                  : { paddingInlineEnd: `calc(${unitInside.length}ch + 1.5rem)` }),
                ...(fillsColumn
                  ? undefined
                  : { width: contentWidth(look, chars, unitInside, extraWidth) }),
                ...style,
              }}
              className={cn(
                "col-start-1 row-start-1 max-w-full",
                fillsColumn && "w-full",
                fieldBoxClassName(look, flag),
              )}
              {...input}
            />
            {unitInside !== undefined && (
              <span className="text-text-muted pointer-events-none col-start-1 row-start-1 me-3 self-center justify-self-end">
                {unitInside}
              </span>
            )}
          </div>
          {unitOutside !== undefined && (
            <span aria-hidden="true" className="text-text whitespace-nowrap">
              {unitOutside}
            </span>
          )}
        </div>
        {action}
      </div>
      {hasWords && (
        <span id={ids.words} className="sr-only">
          {valueInWords}
        </span>
      )}
      {!isInLine &&
        (look === FieldLook.Table && hasMessages ? (
          <div className="flex w-0 min-w-full flex-col gap-1">{messages}</div>
        ) : (
          messages
        ))}
    </div>
  );
  return isInLine && hasMessages ? (
    <>
      {field}
      <UnderLine>{messages}</UnderLine>
    </>
  ) : (
    field
  );
}
