import { Plus } from "lucide-react";
import type { ComponentProps } from "react";
import type { LinkProps } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button/button-link.tsx";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";
import { Tooltip } from "../tooltip/tooltip.tsx";

export interface AddActionProps
  extends Omit<ComponentProps<"button">, "children" | "aria-label" | "type"> {
  /** What it adds, as the action reads ("Add a tag"): its text, or its name when icon-only. */
  label: TextDescriptor;
  /** Only the plus shows, beside the items it adds to; the label names it and is its tooltip. */
  iconOnly?: boolean;
  /** What the tooltip says instead of the label, in a row that already names the rest of it. */
  tooltip?: TextDescriptor;
}

/**
 * A lesser action that puts one more item on something ("+ Add a tag"): a plus and its label in
 * Wellkin Green, read as text, with the 44px target. Beside items already there, `iconOnly`
 * leaves the plus alone, the same plus in the same colour, named by the label, which shows as a
 * tooltip on hover and on keyboard focus until Escape. Every add action draws its plus here, so
 * they all match.
 */
export function AddAction({
  label,
  iconOnly = false,
  tooltip = label,
  className,
  ...props
}: AddActionProps) {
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
  return <Tooltip text={iconOnly ? text(tooltip) : null}>{button}</Tooltip>;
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
