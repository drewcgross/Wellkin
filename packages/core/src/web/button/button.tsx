import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../cn.ts";

// min-h-11/min-w-11: Wellkin's 44px target baseline (spec #21), whatever the label length.
// Disabled reads at a glance, not only on hover: a flat grey fill (or, for a link, grey text) with
// muted text, no hover change, and the not-allowed cursor. The label stays legible.
/** Shared with ButtonLink, so a link styled as a button matches the button exactly. */
export const buttonVariants = cva(
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-on-primary hover:not-disabled:bg-primary-hover disabled:bg-disabled disabled:text-text-muted",
        secondary:
          "border-border-strong bg-surface text-text hover:not-disabled:bg-bg disabled:border-disabled disabled:bg-disabled disabled:text-text-muted border",
        // A lesser action that reads as text ("Change", "+ Add a note"): Wellkin Green and
        // semibold, marked by weight as well as colour, still with the 44px target.
        link: "text-primary disabled:text-text-muted px-0 hover:not-disabled:underline hover:not-disabled:underline-offset-4",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

export type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

/** The shared action button. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant }), className)} {...props} />;
}
