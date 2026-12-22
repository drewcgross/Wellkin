import { FiltersDisclosure } from "@wellkin/core/web";
import type { ReactNode } from "react";
import type { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import {
  type ExerciseFacets,
  type Facet,
  type FacetChoices,
  type FacetOptions,
  facetsOn,
  NO_FACETS,
} from "./exercise-filter.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

export interface ExerciseFiltersProps {
  facets: ExerciseFacets;
  options: FacetOptions;
  onChange: (patch: FacetChoices) => void;
  /** How many exercises the search and filters leave, already rendered, for the narrow sheet. */
  results: string;
  /** What shares the Filters button's row, outside the filters: All or Favourites. */
  beside?: ReactNode;
}

const LEGENDS: Record<Facet, TrainingText> = {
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
 * Activity, family, muscle group, equipment used, who made it and the user's own tags, behind the Core Filters
 * disclosure. Each facet is a set of checkboxes: ticking several widens it (any of them), while
 * the facets narrow together. A facet the library offers nothing for is left out.
 */
export function ExerciseFilters({
  facets,
  options,
  onChange,
  results,
  beside,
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
      on={facetsOn(facets)}
      results={results}
      onClear={() => onChange(NO_FACETS)}
      beside={beside}
    >
      {groups
        .filter(({ choices }) => choices.length > 0)
        .map(({ facet, choices }) => {
          const chosen: readonly string[] = facets[facet];
          const toggle = (value: string, on: boolean) => {
            const values = on ? [...chosen, value] : chosen.filter((v) => v !== value);
            onChange({ [facet]: values });
          };
          return (
            <fieldset key={facet} className="flex flex-col">
              <legend className="mb-1 font-semibold">{say(LEGENDS[facet])}</legend>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-x-3">
                {choices.map(({ value, label }) => (
                  <label key={value} className="flex min-h-11 items-center gap-2">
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
    </FiltersDisclosure>
  );
}
