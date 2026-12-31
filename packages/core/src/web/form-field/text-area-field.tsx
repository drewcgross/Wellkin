import type { ComponentProps } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";
import { FieldLook, fieldBoxClassName } from "./field-look.ts";
import { FieldMessageList, type FieldMessages, useFieldMessages } from "./field-message.tsx";
import { useAtRest } from "./use-at-rest.ts";

export type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "id" | "aria-describedby"> &
  FieldMessages & {
    label: TextDescriptor;
    /** Hides the label but still reads it aloud, where the content around it names the field. */
    labelHidden?: boolean | undefined;
    /** How the box is drawn, as in `FormField`. */
    look?: FieldLook | undefined;
  };

/**
 * A labelled multi-line text field that grows with what is typed, in the same looks and with
 * the same hint, error and missing message as `FormField`.
 */
export function TextAreaField({
  label,
  labelHidden = false,
  look = FieldLook.Outlined,
  hint,
  error: latestError,
  missing: latestMissing,
  className,
  ...textarea
}: TextAreaFieldProps) {
  const text = useText();
  const error = useAtRest(latestError);
  const missing = useAtRest(latestMissing);
  const { ids, flag, controlProps } = useFieldMessages({ hint, error, missing });
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={ids.field} className={labelHidden ? "sr-only" : "font-semibold"}>
        {text(label)}
      </label>
      <textarea
        {...controlProps}
        className={cn(
          fieldBoxClassName(look, flag),
          "field-sizing-content w-full resize-none pt-2.5 pb-2 leading-normal",
        )}
        {...textarea}
      />
      <FieldMessageList hint={hint} error={error} missing={missing} ids={ids} />
    </div>
  );
}
