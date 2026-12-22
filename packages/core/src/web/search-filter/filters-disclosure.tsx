import { ChevronRight } from "lucide-react";
import { type Dispatch, type ReactNode, type SetStateAction, useId, useState } from "react";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { Sheet } from "../sheet/sheet.tsx";
import { useText } from "../text/text.tsx";
import { useWideScreen } from "./use-wide-screen.ts";

type CoreText = DescriptorOf<typeof coreCatalogue>;

export interface FiltersDisclosureProps {
  /** How many of the filters behind the disclosure are on. */
  on: number;
  /** How many results the filters leave, already rendered ("8 measurements"), for the sheet. */
  results: string;
  /** Turns every filter behind the disclosure off, leaving the search. */
  onClear: () => void;
  /** The filters: the module's own controls, which apply as they change. */
  children: ReactNode;
  /**
   * A control that shares the Filters button's row, before it, such as which items to browse
   * (All or Favourites). It isn't one of the filters: Clear filters and the count leave it be.
   */
  beside?: ReactNode;
  /**
   * The filter that leads the open filters, on their top row (beside Clear filters when inline),
   * such as one used far more than the rest. The others follow in `children`.
   */
  lead?: ReactNode;
  /**
   * Whether the filters are open, from `useFiltersOpen`, when the list needs to know: while they
   * are open inline, Clear filters is theirs, so the count leaves it out. Kept inside otherwise.
   */
  state?: FiltersOpen | undefined;
}

/** Whether a list's filters are open, shared by `FiltersDisclosure` and the list's count. */
export interface FiltersOpen {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  /** Open inline above the list: the one Clear filters is at their top, not by the count. */
  inline: boolean;
}

/**
 * Whether a list's filters are open. Opened on a wide screen with filters `on`, they start open,
 * so what narrows the list is in sight.
 */
export function useFiltersOpen(on: number): FiltersOpen {
  const wide = useWideScreen();
  // UI state only: whether the filters are on show.
  const [open, setOpen] = useState(() => on > 0 && wide);
  return { open, setOpen, inline: open && wide };
}

const FILTERS: CoreText = { key: "core.filters.title" };

/**
 * A list's less common filters behind one Filters button which says how many are on, as Filters
 * (2): the list may be narrowed by filters out of sight. The count is the button's, so it never
 * moves the button; the row wraps only for want of width. On a wide screen they open inline; on a
 * narrow one, in a sheet over the list, which says how many results they leave, and Show results
 * closes it. Either way the filters apply as they change, and the one quiet Clear filters sits at
 * their top in a place kept for it, so nothing moves as it comes: beside the `lead` filter inline,
 * beside the sheet's heading in the sheet.
 */
export function FiltersDisclosure({
  on,
  results,
  onClear,
  children,
  beside,
  lead,
  state,
}: FiltersDisclosureProps) {
  const text = useText();
  const id = useId();
  const wide = useWideScreen();
  const own = useFiltersOpen(on);
  const { open, setOpen } = state ?? own;
  const close = () => setOpen(false);
  // Kept in place while no filter is on, out of sight and reach, so nothing moves.
  const clear = (
    <Button
      variant="link"
      onClick={onClear}
      className={`shrink-0 text-sm pointer-fine:min-h-8 ${on > 0 ? "" : "invisible"}`}
    >
      {text({ key: "core.filters.clear" } satisfies CoreText)}
    </Button>
  );
  // Inline, Clear filters tops the open filters, beside the lead; in the sheet it sits beside the
  // sheet's Filters heading instead, so on a narrow screen it reads as clearing every filter, not
  // only the lead it would share a cramped row with.
  const filters = (
    <div className="flex flex-col gap-3">
      {(wide || lead) && (
        <div className="flex min-h-11 items-center justify-between gap-3 pointer-fine:min-h-8">
          <div className="min-w-0">{lead}</div>
          {wide && clear}
        </div>
      )}
      {children}
    </div>
  );

  return (
    <div className="@container flex flex-col gap-2">
      {/* The width alone decides whether Filters shares the row with what is beside it: with room
          for both and a count, they share it; without, Filters takes its own row, count or none. */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
        {beside && <div className="basis-full @[16rem]:basis-auto">{beside}</div>}
        <Button
          variant="link"
          aria-expanded={open}
          aria-controls={wide ? `${id}-filters` : undefined}
          aria-haspopup={wide ? undefined : "dialog"}
          aria-describedby={on > 0 ? `${id}-on` : undefined}
          onClick={() => setOpen((was) => !was)}
          className="ml-auto gap-1"
        >
          {text(FILTERS)}
          {/* The count of the interaction's own state, as a suffix; the description says what it is. */}
          {on > 0 && (
            <span aria-hidden className="tabular-nums">
              {text({ key: "core.filters.count", values: { count: on } })}
            </span>
          )}
          <ChevronRight aria-hidden className={`size-4 ${open && wide ? "rotate-90" : ""}`} />
        </Button>
        {on > 0 && (
          <span id={`${id}-on`} hidden>
            {text({ key: "core.filters.on", values: { count: on } } satisfies CoreText)}
          </span>
        )}
      </div>
      {wide ? (
        <div id={`${id}-filters`} hidden={!open} className="border-border border-t pt-2 pb-1">
          {filters}
        </div>
      ) : (
        open && (
          <Sheet title={text(FILTERS)} onClose={close} action={clear}>
            <div className="flex flex-col gap-6">
              {filters}
              <div className="border-border flex flex-col gap-3 border-t pt-4">
                <p role="status" className="text-text-muted">
                  {results}
                </p>
                <Button onClick={close} className="self-start">
                  {text({ key: "core.filters.showResults" })}
                </Button>
              </div>
            </div>
          </Sheet>
        )
      )}
    </div>
  );
}
