import { Button, Sheet, TextLink, useText } from "@wellkin/core/web";
import { type ReactNode, useId, useState } from "react";
import type { Available } from "../equipment-query.ts";
import { EQUIPMENT_PATH } from "../paths.ts";
import { CountOn, Facet, Tick } from "../facet-parts.tsx";
import { useTrainingText } from "../training-text.ts";
import { useRoutineScope } from "./routine-scope.tsx";
import { FACET_LEGENDS, facetChoices } from "./filter-choices.ts";
import {
  FACETS,
  type Offered,
  type RoutineFacet,
  type RoutineFilters,
  withToggled,
} from "./routine-filters.ts";

/** Which facets are open, kept while a routine is and shared by the panel and the sheet. */
export interface FacetDisclosure {
  isOpen: (facet: RoutineFacet) => boolean;
  toggle: (facet: RoutineFacet) => void;
}

/** Time and Level start open: they are short, and most looked for. */
const FIRST_OPEN: readonly RoutineFacet[] = ["time", "level"];

export function useFacetDisclosure(): FacetDisclosure {
  const [open, setOpen] = useState(FIRST_OPEN);
  return {
    isOpen: (facet) => open.includes(facet),
    toggle: (facet) =>
      setOpen((was) =>
        was.includes(facet) ? was.filter((one) => one !== facet) : [...was, facet],
      ),
  };
}

/** The muscles and the filters beside the list, always on show. */
export function FiltersPanel({ children }: { children: ReactNode }) {
  const text = useText();
  return (
    <section
      aria-label={text({ key: "core.filters.title" })}
      className="card flex w-72 shrink-0 flex-col gap-3 p-4"
    >
      {children}
    </section>
  );
}

/**
 * A button saying how many of what it opens are on, Filters (2), and those choices in a sheet over
 * the list, which says what they leave. They apply as they change; Show results closes the sheet.
 */
export function ChoicesSheet({
  title,
  on,
  spoken,
  open,
  onOpen: setOpen,
  results,
  clear,
  onClear,
  children,
}: {
  /** What the button and the sheet are called, already rendered, as is the rest. */
  title: string;
  on: number;
  /** What `on` counts, for a screen reader. */
  spoken: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** How many routines the filters leave, or why that isn't known, already rendered. */
  results: string;
  /** The action that takes them all off. */
  clear: string;
  onClear: () => void;
  children: ReactNode;
}) {
  const text = useText();
  const id = useId();
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={on > 0 ? `${id}-on` : undefined}
        onClick={() => setOpen(true)}
        className="text-text-strong border-border-strong bg-surface hover:bg-accent-surface active:bg-selected inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg border font-semibold"
      >
        {title}
        <CountOn id={`${id}-on`} count={on} spoken={spoken} />
      </button>
      {open && (
        <Sheet
          title={title}
          onClose={close}
          fullScreenBelow={1280}
          action={
            // Kept in place while none is on, so nothing moves.
            <Button
              variant="link"
              onClick={onClear}
              className={`shrink-0 text-sm ${on > 0 ? "" : "invisible"}`}
            >
              {clear}
            </Button>
          }
          footer={
            <div className="flex w-full flex-col gap-3">
              <p role="status" className="text-text-muted text-sm">
                {results}
              </p>
              <Button onClick={close} className="w-full">
                {text({ key: "core.filters.showResults" })}
              </Button>
            </div>
          }
        >
          {children}
        </Sheet>
      )}
    </>
  );
}

/**
 * The filters: Fits my equipment, or the way to list it first, unless Wellkin's are administered; then each facet's values. Ticking
 * several of one facet widens it; the filters narrow together. Each applies as it changes.
 */
export function RoutineFilterControls({
  filters,
  onChange,
  offered,
  available,
  facets,
}: {
  filters: RoutineFilters;
  onChange: (next: (was: RoutineFilters) => RoutineFilters) => void;
  offered: Offered;
  available: Available | undefined;
  facets: FacetDisclosure;
}) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  const choices = facetChoices(offered, say);
  return (
    <div className="flex flex-col gap-2">
      {system ? null : available?.kind === "notSetUp" ? (
        <div>
          <TextLink to={EQUIPMENT_PATH}>
            {say({ key: "modules.training.catalogue.listEquipment" })}
          </TextLink>
          <p className="text-text-muted text-sm">
            {say({ key: "modules.training.routines.filters.equipment.about" })}
          </p>
        </div>
      ) : (
        // Offered even if the user's equipment can't load, so it can always be turned off: the
        // results say what is wrong.
        <div className="font-semibold">
          <Tick
            label={say({ key: "modules.training.catalogue.fits" })}
            ticked={filters.fits}
            onChange={() => onChange((was) => ({ ...was, fits: !was.fits }))}
            className="gap-2"
          />
        </div>
      )}
      {FACETS.filter((facet) => choices[facet].length > 0).map((facet) => (
        <Facet
          key={facet}
          legend={FACET_LEGENDS[facet]}
          choices={choices[facet]}
          chosen={filters[facet]}
          onToggle={(value) => onChange((was) => withToggled(was, facet, value))}
          open={facets.isOpen(facet)}
          onOpen={() => facets.toggle(facet)}
        />
      ))}
      <div className="pt-1">
        <Tick
          label={say({ key: "modules.training.routines.includesRetired" })}
          ticked={filters.includesRetiredExercise}
          onChange={() =>
            onChange((was) => ({
              ...was,
              includesRetiredExercise: !was.includesRetiredExercise,
            }))
          }
          className="gap-2"
        />
        {/* Last, as it changes what the list holds. */}
        <Tick
          label={say({ key: "modules.training.routines.showRetired" })}
          ticked={filters.showRetired}
          onChange={() => onChange((was) => ({ ...was, showRetired: !was.showRetired }))}
          className="gap-2"
        />
      </div>
    </div>
  );
}
