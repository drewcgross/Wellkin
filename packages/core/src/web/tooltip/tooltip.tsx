import { type ReactNode, useState } from "react";
import { cn } from "../cn.ts";

/**
 * The name of an icon-only control, `text`, shown above it while the pointer is over it or the keyboard
 * has focused it, and put away by Escape without moving either. Hidden from assistive technology,
 * which reads the control's own name. With no `text`, only the control. Core's icon-only actions
 * show their name with it, as the add action and a favourite's star do.
 */
export function Tooltip({
  text,
  className,
  children,
}: {
  text: string | null;
  /** Classes for the wrapper, which takes the control's place in its layout. */
  className?: string;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const shown = (hovered || focused) && !dismissed;
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- only tracks hover and focus for the tooltip; the button inside is the control
    <span
      className={cn("relative inline-flex", className)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={() => {
        setFocused(false);
        setDismissed(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && shown) setDismissed(true);
      }}
    >
      {children}
      {text !== null && (
        <span
          role="tooltip"
          aria-hidden
          hidden={!shown}
          className="bg-text-strong text-surface pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-md px-2 py-1 text-sm font-normal whitespace-nowrap shadow-sm"
        >
          {text}
        </span>
      )}
    </span>
  );
}
