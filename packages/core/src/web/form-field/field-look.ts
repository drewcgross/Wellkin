import { cn } from "../cn.ts";

/** How a field's box is drawn. */
export const FieldLook = {
  /** A box with a border all round, on the surface: forms and settings. */
  Outlined: "outlined",
  /** Underlined, in a table cell whose column heading names it. */
  Table: "table",
  /** Underlined, set into a line of other content, such as a routine step. */
  Inline: "inline",
} as const;

export type FieldLook = (typeof FieldLook)[keyof typeof FieldLook];

/**
 * What a field asks of the user: `invalid` (its value can't be used) or `missing` (it is empty
 * where something is needed). Missing is a softer warning, never an error.
 */
export type FieldFlag = "invalid" | "missing" | undefined;

const underlined = (look: FieldLook) => look !== FieldLook.Outlined;

/**
 * The classes of a field's box in `look`. Hover and focus give way to a flag's colour, which
 * holds while the field is focused. Outlined keeps the page's focus ring; the underlined looks
 * draw focus as a thicker underline on a tint.
 */
export function fieldBoxClassName(look: FieldLook, flag: FieldFlag): string {
  const base =
    "text-text placeholder:text-text-muted min-h-11 min-w-0 disabled:text-text-muted disabled:cursor-not-allowed";
  if (underlined(look)) {
    return cn(
      base,
      "border-border-strong rounded-none border-0 border-b bg-transparent px-1.5 tabular-nums",
      "focus:bg-focus/8 focus:outline-none",
      flag === undefined && "hover:border-text focus:border-focus focus:border-b-2",
      flag === "invalid" && "border-error border-b-2",
      flag === "missing" && "border-warning border-b-2",
    );
  }
  return cn(
    base,
    "border-border-strong bg-surface rounded-lg border px-3",
    "disabled:bg-bg",
    // Read-only reads as fixed: the page background, not the editable surface.
    "read-only:bg-bg",
    flag === undefined && "hover:border-text",
    flag === "invalid" && "border-error border-2",
    flag === "missing" && "border-warning border-2",
  );
}

/**
 * A width that fits `chars` characters, the longest value the field takes, plus the box's
 * padding and a flagged border, and a unit drawn inside its end.
 */
export function contentWidth(look: FieldLook, chars: number, unitInside?: string): string {
  // Outlined: 12px padding and up to 2px border each side. Underlined: 6px padding, no side border.
  const [frame, endPadding] = underlined(look) ? ["14px", "6px"] : ["28px", "12px"];
  const unit = unitInside === undefined ? "" : ` + ${unitInside.length}ch + 1.5rem - ${endPadding}`;
  return `calc(${Math.max(chars, 2)}ch + ${frame}${unit})`;
}
