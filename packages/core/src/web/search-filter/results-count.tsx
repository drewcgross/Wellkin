import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { useText } from "../text/text.tsx";

export interface ResultsCountProps {
  /** How many results the list shows, already rendered ("8 measurements"). */
  children: string;
  /** Turns the list's filters off, leaving the search; offered while any are on and closed. */
  onClearFilters?: (() => void) | undefined;
}

const CLEAR: DescriptorOf<typeof coreCatalogue> = { key: "core.filters.clear" };

/**
 * How many results a searched or filtered list shows, announced as it changes, with a quiet Clear
 * filters beside it while filters are on and not open inline (`FiltersOpen.inline`), where Clear
 * filters is theirs. With a mouse the row is compact, as filter rows are; touch keeps a finger's
 * height.
 */
export function ResultsCount({ children, onClearFilters }: ResultsCountProps) {
  const text = useText();
  return (
    // As tall as Clear filters whether or not it shows, so the list below never moves as it comes.
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-1 pointer-fine:min-h-8">
      {/* A label holds no count, so it is said here, and announced as the list changes. */}
      <p role="status" className="text-text-muted text-sm">
        {children}
      </p>
      {onClearFilters && (
        <Button variant="link" onClick={onClearFilters} className="text-sm pointer-fine:min-h-8">
          {text(CLEAR)}
        </Button>
      )}
    </div>
  );
}
