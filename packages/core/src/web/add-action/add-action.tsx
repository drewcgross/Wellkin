import { Plus } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import type { LinkProps } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button/button-link.tsx";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface AddActionProps
  extends Omit<ComponentProps<"button">, "children" | "aria-label" | "type"> {
  /** What it adds, as the action reads ("Add a tag"): its text, or its name when icon-only. */
  label: TextDescriptor;
  /** Only the plus shows, beside the items it adds to; the label names it and is its tooltip. */
  iconOnly?: boolean;
}

/**
 * A lesser action that puts one more item on something ("+ Add a tag"): a plus and its label in
 * Wellkin Green, read as text, with the 44px target. Beside items already there, `iconOnly`
 * leaves the plus alone, the same plus in the same colour, named by the label, which shows as a
 * tooltip on hover and on keyboard focus until Escape. Every add action draws its plus here, so
 * they all match.
 */
export function AddAction({ label, iconOnly = false, className, ...props }: AddActionProps) {
  const text = useText();
  const name = text(label);
  const button = (
    <Button
      variant="link"
      className={cn(ADD_ACTION, className)}
      aria-label={iconOnly ? name : undefined}
      {...props}
    >
      {PLUS}
      {!iconOnly && name}
    </Button>
  );
  // Wrapped either way, so the button keeps its place, and focus, as it turns icon-only or back.
  return <Tooltip text={iconOnly ? name : null}>{button}</Tooltip>;
}

const ADD_ACTION = "gap-1 text-sm";
const PLUS = <Plus aria-hidden className="size-4 shrink-0" />;

export interface AddActionLinkProps extends Omit<LinkProps, "children"> {
  /** What it adds, as the action reads ("Add a description"). */
  label: TextDescriptor;
}

/**
 * An add action that goes somewhere to add, as "+ Add a description" opens the exercise's editor:
 * AddAction's plus, label, colour and target, as a link. Always labelled: a link going elsewhere
 * says where.
 */
export function AddActionLink({ label, className, ...props }: AddActionLinkProps) {
  const text = useText();
  return (
    <ButtonLink variant="link" className={cn(ADD_ACTION, className)} {...props}>
      {PLUS}
      {text(label)}
    </ButtonLink>
  );
}

/**
 * The name of an icon-only control, `text`, shown above it while the pointer is over it or the keyboard
 * has focused it, and put away by Escape without moving either. Hidden from assistive technology,
 * which reads the control's own name. With no `text`, only the control.
 */
function Tooltip({ text, children }: { text: string | null; children: ReactNode }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const shown = (hovered || focused) && !dismissed;
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- only tracks hover and focus for the tooltip; the button inside is the control
    <span
      className="relative inline-flex"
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
