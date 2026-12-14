import { ChevronRight } from "lucide-react";
import { Link, type LinkProps } from "react-router";
import { cn } from "../cn.ts";

export type TextLinkProps = LinkProps & {
  /** Adds a trailing chevron, for a link that leads on to more ("View history >"). */
  chevron?: boolean | undefined;
};

/**
 * A link that reads as text rather than a button: Wellkin Green and semibold, standing on its own
 * beside a heading or under a list. Weight and the chevron mark it as well as colour, and it keeps
 * the 44px target.
 */
export function TextLink({ chevron = false, className, children, ...props }: TextLinkProps) {
  return (
    <Link
      className={cn(
        "text-primary inline-flex min-h-11 items-center gap-1 font-semibold no-underline hover:underline",
        className,
      )}
      {...props}
    >
      {children}
      {chevron ? <ChevronRight aria-hidden className="size-4" /> : null}
    </Link>
  );
}
