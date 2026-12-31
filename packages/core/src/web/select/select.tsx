import type { ComponentProps } from "react";
import { cn } from "../cn.ts";
import { FieldLook, fieldBoxClassName } from "../form-field/field-look.ts";

export interface SelectProps extends ComponentProps<"select"> {
  /** How the box is drawn, as in `FormField`. */
  look?: FieldLook | undefined;
  /** Sizes an underlined select to its longest option, in characters; else it fills its place. */
  chars?: number | undefined;
}

// An underlined select's padding beside its text: 6px before it, 24px for the chevron after, and
// a little slack. A table cell on a small phone takes less, and on the narrowest smaller text too.
const ROOM = "[--select-room:34px]";
const TABLE_ROOM = `${ROOM} max-[389px]:pe-4 max-[359px]:[--select-room:14px] max-[359px]:ps-0.5 max-[359px]:pe-3 max-[359px]:text-sm`;

/**
 * The shared native select, styled like a form field: full width unless `className` narrows it.
 * In a table or a line of content (`look`) it is underlined, with a small chevron. The caller
 * labels it, with a `<label htmlFor>` or an accessible name.
 */
export function Select({
  look = FieldLook.Outlined,
  chars,
  className,
  style,
  ...props
}: SelectProps) {
  if (look === FieldLook.Outlined) {
    return (
      <select
        className={cn(
          "border-border-strong bg-surface text-text disabled:bg-bg disabled:text-text-muted min-h-11 w-full rounded-lg border px-3 disabled:cursor-not-allowed",
          className,
        )}
        style={style}
        {...props}
      />
    );
  }
  return (
    <span className={cn("relative max-w-full", chars === undefined ? "flex" : "inline-flex")}>
      <select
        className={cn(
          fieldBoxClassName(look, undefined),
          "max-w-full cursor-pointer appearance-none pe-6",
          look === FieldLook.Table ? TABLE_ROOM : ROOM,
          chars === undefined && "w-full",
          className,
        )}
        style={{
          ...(chars === undefined ? undefined : { width: `calc(${chars}ch + var(--select-room))` }),
          ...style,
        }}
        {...props}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute end-1.5 top-1/2 -translate-y-1/2 border-x-[5px] border-t-[5px] border-x-transparent border-t-current max-[389px]:end-0.5 max-[359px]:end-0"
      />
    </span>
  );
}
