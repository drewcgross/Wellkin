import { FiltersDisclosure, type FiltersOpen } from "@wellkin/core/web";
import type { ReactNode } from "react";
import type { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import {
  type ExerciseFacets,
  type Facet,
  type FacetChoices,
  type FacetOptions,
} from "./exercise-filter.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

export interface ExerciseFiltersProps {
  facets: ExerciseFacets;
  options: FacetOptions;
  onChange: (patch: FacetChoices) => void;
  /** Show retired: the user's retired exercises are listed too. */
  retired: boolean;
  onRetiredChange: (retired: boolean) => void;
  /** How many of the filters are on: Fits my equipment, the facets chosen, and Show retired. */
  on: number;
  /** Turns Fits my equipment, the facets and Show retired off. */
  onClear: () => void;
  /** How many exercises the search and filters leave, already rendered, for the narrow sheet. */
  results: string;
  /** What shares the Filters button's row, outside the filters: All or Favourites. */
  beside?: ReactNode;
  /** What leads the filters, before the facets: Fits my equipment, or the way to list equipment. */
  lead?: ReactNode;
  /** Whether the filters are open, shared with the count's Clear filters. */
  state: FiltersOpen;
}

/** What each of the library's facets is called. */
export const EXERCISE_LEGENDS: Record<Facet, TrainingText> = {
  activity: { key: "modules.training.filters.activity" },
  family: { key: "modules.training.filters.family" },
  muscle: { key: "modules.training.filters.muscle" },
  uses: { key: "modules.training.filters.uses" },
  origin: { key: "modules.training.filters.origin" },
  tag: { key: "modules.training.filters.tag" },
};

const ORIGINS: Record<ExerciseOrigin, TrainingText> = {
  system: { key: "modules.training.filters.origin.system" },
  private: { key: "modules.training.filters.origin.private" },
};

/**
 * Fits my equipment first (`lead`), then activity, family, muscle group, equipment used, who made
 * it and the user's own tags, behind the Core Filters disclosure. Each facet is a set of checkboxes: ticking several widens it (any of them), while
 * the facets narrow together. A facet the library offers nothing for is left out. Show retired
 * comes last: it is seldom wanted, and changes what the list holds, so it counts as a filter.
 * With a mouse the rows are compact, as a full catalogue offers some eighty values; a touch
 * screen keeps them a finger's height.
 */
export function ExerciseFilters({
  facets,
  options,
  onChange,
  retired,
  onRetiredChange,
  on,
  onClear,
  results,
  beside,
  lead,
  state,
}: ExerciseFiltersProps) {
  const say = useTrainingText();
  const named = (facet: Exclude<Facet, "origin">) =>
    options[facet].map(({ id, name }) => ({ value: id, label: name }));
  const groups: { facet: Facet; choices: { value: string; label: string }[] }[] = [
    { facet: "activity", choices: named("activity") },
    { facet: "family", choices: named("family") },
    { facet: "muscle", choices: named("muscle") },
    { facet: "uses", choices: named("uses") },
    {
      facet: "origin",
      choices: options.origin.map((origin) => ({ value: origin, label: say(ORIGINS[origin]) })),
    },
    { facet: "tag", choices: named("tag") },
  ];

  return (
    <FiltersDisclosure
      on={on}
      results={results}
      onClear={onClear}
      beside={beside}
      lead={lead}
      state={state}
    >
      {groups
        .filter(({ choices }) => choices.length > 0)
        .map(({ facet, choices }) => {
          const chosen: readonly string[] = facets[facet];
          const toggle = (value: string, ticked: boolean) => {
            const values = ticked ? [...chosen, value] : chosen.filter((v) => v !== value);
            onChange({ [facet]: values });
          };
          return (
            <fieldset key={facet} className="flex flex-col">
              <legend className="mb-1 font-semibold">{say(EXERCISE_LEGENDS[facet])}</legend>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-x-3">
                {choices.map(({ value, label }) => (
                  <label
                    key={value}
                    className="flex min-h-11 items-center gap-2 pointer-fine:min-h-8"
                  >
                    <input
                      type="checkbox"
                      className="accent-primary size-5 shrink-0"
                      checked={chosen.includes(value)}
                      onChange={(event) => toggle(value, event.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      <label className="flex min-h-11 items-center gap-2 pointer-fine:min-h-8">
        <input
          type="checkbox"
          className="accent-primary size-5 shrink-0"
          checked={retired}
          onChange={(event) => onRetiredChange(event.target.checked)}
        />
        {say({ key: "modules.training.catalogue.showRetired" })}
      </label>
    </FiltersDisclosure>
  );
}
