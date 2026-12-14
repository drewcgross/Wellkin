import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../cn.ts";

// min-h-11/min-w-11: Wellkin's 44px target baseline (spec #21), whatever the label length.
/** Shared with ButtonLink, so a link styled as a button matches the button exactly. */
export const buttonVariants = cva(
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-primary-hover",
        secondary: "border-border-strong bg-surface text-text hover:bg-bg border",
        // A lesser action inline with text ("Now · Change"): underlined, so it reads as actionable
        // without a box, still with the 44px target.
        link: "text-primary px-0 underline underline-offset-4",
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
