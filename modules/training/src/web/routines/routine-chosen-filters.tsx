import { X } from "lucide-react";
import { useRef } from "react";
import { useTrainingText } from "../training-text.ts";
import { lowerFirst } from "../names-text.ts";
import { facetChoices } from "./filter-choices.ts";
import { withPicked } from "./routine-muscle-filter.ts";
import { FACETS, type Offered, type RoutineFilters, withToggled } from "./routine-filters.ts";
import { muscleName } from "./summary-text.ts";

interface Chosen {
  key: string;
  label: string;
  /** The filters without it. */
  without: (filters: RoutineFilters) => RoutineFilters;
}

/**
 * Each muscle and filter chosen, as a pill that takes it off, so what narrows the list is in sight while the
 * filters are closed or out of view. Taking one off moves focus to the next, or the one before.
 */
export function ChosenFilters({
  filters,
  onChange,
  offered,
  onNoneLeft,
}: {
  filters: RoutineFilters;
  onChange: (next: (was: RoutineFilters) => RoutineFilters) => void;
  offered: Offered;
  /** The last one was taken off: focus needs somewhere else to go. */
  onNoneLeft: () => void;
}) {
  const say = useTrainingText();
  const list = useRef<HTMLUListElement>(null);
  const choices = facetChoices(offered, say);
  const chosen: Chosen[] = [
    ...(["work", "avoid"] as const).flatMap((mode) =>
      filters[mode].map((id) => ({
        key: `${mode}:${id}`,
        label: say({
          key: `modules.training.routines.byMuscle.chosen.${mode}`,
          values: { muscle: lowerFirst(muscleName(id)) },
        }),
        without: (was: RoutineFilters) =>
          was[mode].includes(id) ? { ...was, ...withPicked(was, mode, id) } : was,
      })),
    ),
    ...(filters.fits
      ? [
          {
            key: "fits",
            label: say({ key: "modules.training.catalogue.fits" }),
            without: (was: RoutineFilters) => ({ ...was, fits: false }),
          },
        ]
      : []),
    ...FACETS.flatMap((facet) => {
      const values: readonly string[] = filters[facet];
      return choices[facet]
        .filter(({ value }) => values.includes(value))
        .map(({ value, alone }) => ({
          key: `${facet}:${value}`,
          label: alone,
          without: (was: RoutineFilters) => {
            const still: readonly string[] = was[facet];
            return still.includes(value) ? withToggled(was, facet, value) : was;
          },
        }));
    }),
    ...(filters.includesRetiredExercise
      ? [
          {
            key: "retired",
            label: say({ key: "modules.training.routines.includesRetired" }),
            without: (was: RoutineFilters) => ({ ...was, includesRetiredExercise: false }),
          },
        ]
      : []),
    ...(filters.showRetired
      ? [
          {
            key: "showRetired",
            label: say({ key: "modules.training.routines.showRetired" }),
            without: (was: RoutineFilters) => ({ ...was, showRetired: false }),
          },
        ]
      : []),
  ];
  if (chosen.length === 0) return null;
  const takeOff = ({ without }: Chosen, index: number) => {
    const pills = list.current?.querySelectorAll("button");
    const next = pills?.[index + 1] ?? pills?.[index - 1];
    if (next) next.focus();
    else onNoneLeft();
    onChange(without);
  };
  return (
    <ul
      ref={list}
      aria-label={say({ key: "modules.training.routines.filters.chosen" })}
      className="flex flex-wrap gap-2"
    >
      {chosen.map((filter, index) => (
        <li key={filter.key} className="flex min-w-0">
          <button
            type="button"
            aria-label={say({
              key: "modules.training.routines.filters.chosen.remove",
              values: { filter: filter.label },
            })}
            onClick={() => takeOff(filter, index)}
            className="bg-accent-surface text-text hover:border-primary active:bg-selected inline-flex min-h-11 items-center gap-1.5 rounded-full border border-transparent px-3 text-left text-sm font-semibold pointer-fine:min-h-8"
          >
            {/* The chosen filter's own name, not a label. */}
            {filter.label}
            <X aria-hidden className="size-3.5 shrink-0" />
          </button>
        </li>
      ))}
    </ul>
  );
}
