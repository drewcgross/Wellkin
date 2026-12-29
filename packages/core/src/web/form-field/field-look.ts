import { cn } from "../cn.ts";

/** How a field's box is drawn. */
export const FieldLook = {
  /** A box with a border all round, on the surface: forms and settings. */
  Outlined: "outlined",
  /** Underlined, in a table cell whose column heading names it. */
  Table: "table",
  /** Underlined, set into a line of other content, such as a step in a list of steps. */
  Inline: "inline",
} as const;

export type FieldLook = (typeof FieldLook)[keyof typeof FieldLook];

/**
 * What a field asks of the user: `invalid` (its value can't be used) or `missing` (it is empty
 * where something is needed). Missing is a softer warning, never an error. An unflagged field
 * has none (`undefined`).
 */
export const FieldFlag = {
  Invalid: "invalid",
  Missing: "missing",
} as const;

export type FieldFlag = (typeof FieldFlag)[keyof typeof FieldFlag];

/** A flag's colour, for the box's border and for its message. */
export const FIELD_FLAG_CLASSES: Readonly<Record<FieldFlag, { border: string; text: string }>> = {
  invalid: { border: "border-error", text: "text-error" },
  missing: { border: "border-warning", text: "text-warning" },
};

const underlined = (look: FieldLook) => look !== FieldLook.Outlined;

/**
 * The classes of a field's box in `look`. Hover and focus give way to a flag's colour, which
 * holds while the field is focused. Outlined keeps the page's focus ring. The underlined looks
 * draw focus as a thicker focus-coloured underline on a tint; a flagged one keeps its flag's
 * underline, so it keeps the page's focus ring too.
 */
export function fieldBoxClassName(look: FieldLook, flag: FieldFlag | undefined): string {
  const base =
    "text-text placeholder:text-text-muted min-h-11 min-w-0 disabled:text-text-muted disabled:cursor-not-allowed";
  const flagBorder = flag && FIELD_FLAG_CLASSES[flag].border;
  if (underlined(look)) {
    return cn(
      base,
      "border-border-strong rounded-none border-0 border-b bg-transparent px-1.5 tabular-nums",
      "focus:bg-focus/8",
      flag === undefined
        ? "hover:border-text focus:border-focus focus:border-b-2 focus:outline-none"
        : [flagBorder, "border-b-2"],
    );
  }
  return cn(
    base,
    "border-border-strong bg-surface rounded-lg border px-3",
    "disabled:bg-bg",
    // Read-only reads as fixed: the page background, not the editable surface.
    "read-only:bg-bg",
    flag === undefined ? "hover:border-text" : [flagBorder, "border-2"],
  );
}

/**
 * A width that fits `chars` characters, the longest value the field takes, plus the box's
 * padding and a flagged border, a unit drawn inside its end, and any `extra` CSS length.
 */
export function contentWidth(
  look: FieldLook,
  chars: number,
  unitInside?: string,
  extra?: string,
): string {
  // Outlined: 12px padding and up to 2px border each side. Underlined: 6px padding, no side border.
  const [frame, endPadding] = underlined(look) ? ["14px", "6px"] : ["28px", "12px"];
  const unit = unitInside === undefined ? "" : ` + ${unitInside.length}ch + 1.5rem - ${endPadding}`;
  const more = extra === undefined ? "" : ` + ${extra}`;
  return `calc(${Math.max(chars, 2)}ch + ${frame}${unit}${more})`;
}
