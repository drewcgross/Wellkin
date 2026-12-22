import { ChevronRight } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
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
}

const FILTERS: CoreText = { key: "core.filters.title" };

/**
 * A list's less common filters behind one Filters button which, while closed, says how many are
 * on: the list may be narrowed by filters out of sight. On a wide screen they open inline; on a
 * narrow one, in a sheet over the list, which says how many results they leave and offers Clear
 * filters, and Show results to close it. The filters apply as they change, either way. Opened on
 * a wide screen with filters on, they start open, so what narrows the list is in sight.
 */
export function FiltersDisclosure({
  on,
  results,
  onClear,
  children,
  beside,
}: FiltersDisclosureProps) {
  const text = useText();
  const id = useId();
  const wide = useWideScreen();
  // UI state only: whether the filters are on show.
  const [open, setOpen] = useState(() => on > 0 && wide);
  const close = () => setOpen(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
        {beside}
        <span className="flex flex-wrap items-center gap-x-2">
          <Button
            variant="link"
            aria-expanded={open}
            aria-controls={wide ? `${id}-filters` : undefined}
            aria-haspopup={wide ? undefined : "dialog"}
            aria-describedby={on > 0 ? `${id}-on` : undefined}
            onClick={() => setOpen((was) => !was)}
            className="gap-1"
          >
            {text(FILTERS)}
            <ChevronRight aria-hidden className={`size-4 ${open && wide ? "rotate-90" : ""}`} />
          </Button>
          {on > 0 && (
            <span id={`${id}-on`} className="text-text-muted text-sm">
              {text({ key: "core.filters.on", values: { count: on } } satisfies CoreText)}
            </span>
          )}
        </span>
      </div>
      {wide ? (
        <div id={`${id}-filters`} hidden={!open} className="flex flex-col gap-3 pb-2">
          {children}
        </div>
      ) : (
        open && (
          <Sheet title={text(FILTERS)} onClose={close}>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">{children}</div>
              <div className="border-border flex flex-col gap-3 border-t pt-4">
                <p role="status" className="text-text-muted">
                  {results}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={close}>{text({ key: "core.filters.showResults" })}</Button>
                  {on > 0 && (
                    <Button variant="secondary" onClick={onClear}>
                      {text({ key: "core.filters.clear" } satisfies CoreText)}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Sheet>
        )
      )}
    </div>
  );
}
