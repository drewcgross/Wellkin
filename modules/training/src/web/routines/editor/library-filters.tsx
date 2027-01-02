import { Button, Sheet, TextLink, useText } from "@wellkin/core/web";
import { useRef } from "react";
import type { Available } from "../../equipment-query.ts";
import type { Facet as FacetName, FacetOptions } from "../../exercise-filter.ts";
import { EXERCISE_LEGENDS } from "../../exercise-filters.tsx";
import { Facet, Tick } from "../../facet-parts.tsx";
import { EQUIPMENT_PATH } from "../../paths.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { useRoutineScope } from "../routine-scope.tsx";
import type { LibraryView } from "./use-library-view.ts";

/** The Exercise Library's facets offered beside a routine: all but who made an exercise. */
const OFFERED = ["activity", "family", "muscle", "uses", "tag"] as const satisfies FacetName[];

const LEGENDS: Record<(typeof OFFERED)[number], TrainingText> = {
  ...EXERCISE_LEGENDS,
  uses: { key: "modules.training.detail.equipment" },
};

export interface LibraryFiltersProps {
  view: LibraryView;
  options: FacetOptions;
  available: Available;
}

/**
 * Fits my equipment, or the way to list it, unless the routine is a system one; then each facet the library has values for. Ticking
 * several of one facet widens it; the filters narrow together. Each applies as it changes.
 */
export function LibraryFilters({ view, options, available }: LibraryFiltersProps) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  return (
    <>
      {!system && (
        <div className="pb-1 font-semibold">
          {available.kind === "notSetUp" ? (
            <TextLink to={EQUIPMENT_PATH}>
              {say({ key: "modules.training.catalogue.listEquipment" })}
            </TextLink>
          ) : (
            <Tick
              label={say({ key: "modules.training.catalogue.fits" })}
              ticked={view.isFitting}
              onChange={() => view.setFitting(!view.isFitting)}
              className="gap-2"
            />
          )}
        </div>
      )}
      {OFFERED.filter((facet) => options[facet].length > 0).map((facet) => (
        <Facet
          key={facet}
          inPanel
          legend={LEGENDS[facet]}
          choices={options[facet].map(({ id, name }) => ({ value: id, label: name }))}
          chosen={view.facets[facet]}
          onToggle={(value) => view.toggleFacet(facet, value)}
          open={view.isFacetOpen(facet)}
          onOpen={() => view.toggleFacetOpen(facet)}
        />
      ))}
    </>
  );
}

/** The filters in a sheet over the library, where it fills the screen. */
export function LibraryFiltersSheet({
  results,
  ...props
}: LibraryFiltersProps & {
  /** How many exercises the filters leave, already rendered. */
  results: string;
}) {
  const text = useText();
  const filters = useRef<HTMLDivElement>(null);
  const { view } = props;
  const title = text({ key: "core.filters.title" });
  const close = () => view.setFiltersOpen(false);
  return (
    <Sheet
      title={title}
      onClose={close}
      fullScreenBelow={1280}
      action={
        // Kept in place while none is on, so nothing moves.
        <Button
          variant="link"
          className={view.filtersOn > 0 ? "" : "invisible"}
          onClick={() => {
            view.clearFilters();
            // It is gone now, so focus goes to the filters it cleared.
            filters.current?.focus();
          }}
        >
          {text({ key: "core.filters.clear" })}
        </Button>
      }
      footer={
        <>
          <p role="status" className="text-text-muted text-sm sm:me-auto sm:self-center">
            {results}
          </p>
          <Button onClick={close}>{text({ key: "core.filters.showResults" })}</Button>
        </>
      }
    >
      <div ref={filters} role="group" aria-label={title} tabIndex={-1} className="outline-none">
        <LibraryFilters {...props} />
      </div>
    </Sheet>
  );
}
