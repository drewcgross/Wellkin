import type { ComponentProps, ReactNode } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";
import type { ControlWidth } from "./control-width.ts";
import { contentWidth, FieldLook, fieldBoxClassName } from "./field-look.ts";
import { FieldMessageList, type FieldMessages, useFieldMessages } from "./field-message.tsx";

/** Where a field's unit is shown. */
export type UnitPosition = "inside" | "outside" | "none";

export type FormFieldProps = Omit<ComponentProps<"input">, "id" | "aria-describedby"> &
  FieldMessages & {
    label: TextDescriptor;
    /**
     * Shows the label inside the empty box, as its placeholder, rather than above it: for a lone
     * field whose purpose is plain, such as a search box. It still names the field.
     */
    labelInside?: boolean | undefined;
    /**
     * Hides the label but still reads it aloud: for a table cell, whose column heading shows it.
     */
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
  };

/**
 * A labelled text input with an optional unit, hint and inline error or missing message. The
 * hint and message are the input's accessible description, and an error marks it invalid.
 */
export function FormField({
  label,
  labelInside = false,
  labelHidden = false,
  look = FieldLook.Outlined,
  unit,
  unitPosition = "inside",
  unitInLabel = true,
  context,
  action,
  hint,
  error,
  missing,
  width,
  chars,
  className,
  style,
  ...input
}: FormFieldProps) {
  const text = useText();
  const { ids, describedBy, flag } = useFieldMessages({ hint, error, missing }, !!context);
  const unitInside = unitPosition === "inside" ? unit : undefined;
  const unitOutside = unitPosition === "outside" ? unit : undefined;
  const labelShown = !labelInside && !labelHidden;

  return (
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
      <div className={cn("flex items-stretch gap-x-2", chars !== undefined && "max-w-full", width)}>
        <div className={cn("flex min-w-0 items-center gap-x-1.5", chars === undefined && "flex-1")}>
          {/* The unit overlays the input's end; the input keeps room for it, so text never runs under. */}
          <div className={cn("grid min-w-0 self-stretch", chars === undefined && "flex-1")}>
            <input
              id={ids.field}
              type="text"
              aria-describedby={describedBy}
              aria-invalid={error ? true : undefined}
              data-missing={flag === "missing" ? true : undefined}
              placeholder={labelInside ? text(label) : undefined}
              style={{
                ...(unitInside === undefined
                  ? undefined
                  : { paddingInlineEnd: `calc(${unitInside.length}ch + 1.5rem)` }),
                ...(chars === undefined
                  ? undefined
                  : { width: contentWidth(look, chars, unitInside), maxWidth: "100%" }),
                ...style,
              }}
              className={cn(
                "col-start-1 row-start-1",
                chars === undefined && "w-full",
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
      <FieldMessageList hint={hint} error={error} missing={missing} ids={ids} />
    </div>
  );
}
