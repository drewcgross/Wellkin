import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface ListDetailLayoutProps {
  /**
   * Names the page for navigation, an h2 under the module's h1. Hidden: the module's current tab
   * names the page on screen.
   */
  heading: TextDescriptor;
  /** The list, with its search and filters above it and its main action by its heading. */
  list: ReactNode;
  /** The chosen item's detail, which names the item; none when no item is chosen. */
  detail?: ReactNode;
  /** Beside the list on a wide screen while no item is chosen: what choosing one shows. */
  placeholder: ReactNode;
  /** The list's own address and its name: the way back from an item on a narrow screen. */
  back: { to: string; label: TextDescriptor };
}

/**
 * Find an item among many, then see it: the list beside the chosen item's detail when there is
 * room for both, never choosing an item for the user. Where there isn't, the two take turns: the
 * list, then an item's detail with a visible way back to the list. Width is the layout's own, not
 * the screen's, so the turns follow the space the page gives it. The list stays mounted while an
 * item shows, so its search, filters and scroll survive the trip there and back.
 */
export function ListDetailLayout({
  heading,
  list,
  detail,
  placeholder,
  back,
}: ListDetailLayoutProps) {
  const text = useText();
  const chosen = detail !== undefined && detail !== null;
  return (
    <div className="@container">
      <h2 className="sr-only">{text(heading)}</h2>
      <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-start">
        <div className={cn("@3xl:w-72 @3xl:shrink-0", chosen && "@max-3xl:hidden")}>{list}</div>
        {chosen ? (
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Link
              to={back.to}
              className="text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1 self-start no-underline @3xl:hidden"
            >
              <ChevronLeft aria-hidden className="size-4" />
              {text(back.label)}
            </Link>
            {detail}
          </div>
        ) : (
          <div className="text-text-muted min-w-0 flex-1 @max-3xl:hidden">{placeholder}</div>
        )}
      </div>
    </div>
  );
}
