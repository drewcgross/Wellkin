import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../cn.ts";

/** The least room between a tooltip and the window's side. */
const EDGE = 8;

/**
 * The name of an icon-only control, `text`, shown above it while the pointer is over it or the keyboard
 * has focused it, and put away by Escape without moving either. Near the
 * window's side it moves along to show whole. Hidden from assistive technology,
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
  const tooltip = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = tooltip.current;
    if (!shown || box === null) return;
    box.style.left = "50%";
    const { left, right } = box.getBoundingClientRect();
    const past = Math.max(right + EDGE - document.documentElement.clientWidth, 0);
    const short = Math.max(EDGE - left, 0);
    box.style.left = `calc(50% + ${short - past}px)`;
  }, [shown]);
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
          ref={tooltip}
          role="tooltip"
          aria-hidden
          hidden={!shown}
          className="bg-text-strong text-surface pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-max max-w-[min(20rem,calc(100vw-1rem))] -translate-x-1/2 rounded-md px-2 py-1 text-sm font-normal shadow-sm"
        >
          {text}
        </span>
      )}
    </span>
  );
}
