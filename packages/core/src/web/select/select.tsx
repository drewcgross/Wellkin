import type { ComponentProps } from "react";
import { cn } from "../cn.ts";

/**
 * The shared native select, styled like a form field: full width unless `className` narrows it.
 * The caller labels it, with a `<label htmlFor>` or an accessible name.
 */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "border-border-strong bg-surface text-text disabled:bg-bg disabled:text-text-muted min-h-11 w-full rounded-lg border px-3 disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}
