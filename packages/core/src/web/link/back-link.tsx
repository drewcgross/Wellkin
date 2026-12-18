import { ChevronLeft } from "lucide-react";
import { Link, type To } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

/** A page to go back to: its address, the history state it is shown with, and its name. */
export interface Destination {
  to: To;
  /** The view as the user left it, such as a list's search, kept out of the address. */
  state?: unknown;
  label: TextDescriptor;
}

export interface BackLinkProps {
  back: Destination;
  className?: string | undefined;
}

/** The way back above a page's heading, named by the page it leads to. */
export function BackLink({ back, className }: BackLinkProps) {
  const text = useText();
  return (
    <Link
      to={back.to}
      state={back.state}
      className={cn(
        "text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1 self-start no-underline",
        className,
      )}
    >
      <ChevronLeft aria-hidden className="size-4" />
      {text(back.label)}
    </Link>
  );
}
