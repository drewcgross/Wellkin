import { NoMatch, ResultsCount, SearchField } from "@wellkin/core/web";
import { useId, useMemo } from "react";
import { NavLink } from "react-router";
import { useCatalogueView } from "./catalogue-view.ts";
import { facetOptions, facetsOn, filterExercises, NO_FACETS } from "./exercise-filter.ts";
import { ExerciseFilters } from "./exercise-filters.tsx";
import { byActivity, searchExercises } from "./exercise-search.ts";
import type { ExerciseSummary } from "./exercises-query.ts";
import { exercisePath } from "./paths.ts";
import { useRequirementText } from "./requirement-text.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

export interface ExerciseCatalogueProps {
  /** The library, in library order. */
  exercises: readonly ExerciseSummary[];
}

/**
 * The exercise library as a compact catalogue browser in a panel: search by name and alternate
 * names, always on show, with the facets behind Filters, then the exercises grouped by activity,
 * each with its equipment and, if it is the user's own, Yours. Every exercise is listed alike: nothing suggests one is
 * recommended or suitable.
 */
export function ExerciseCatalogue({ exercises }: ExerciseCatalogueProps) {
  const say = useTrainingText();
  const requirement = useRequirementText();
  const id = useId();
  const options = useMemo(() => facetOptions(exercises), [exercises]);
  const { search, facets, changeSearch, changeFacets, clearAll, linkTo } =
    useCatalogueView(options);
  const filtered = facetsOn(facets) > 0;
  const shown = searchExercises(filterExercises(exercises, facets), search);
  const count = say({ key: "modules.training.catalogue.count", values: { count: shown.length } });

  return (
    <nav
      aria-label={say({ key: "modules.training.exercises" })}
      className="card flex flex-col gap-4 p-3"
    >
      <div role="search">
        <SearchField
          label={{ key: "modules.training.catalogue.search" } satisfies TrainingText}
          value={search}
          onChange={changeSearch}
        />
      </div>
      {exercises.length > 0 && (
        <ExerciseFilters
          facets={facets}
          options={options}
          onChange={changeFacets}
          results={count}
        />
      )}
      <ResultsCount onClearFilters={filtered ? () => changeFacets(NO_FACETS) : undefined}>
        {count}
      </ResultsCount>
      {exercises.length === 0 ? (
        <p className="text-text-muted px-1">{say({ key: "modules.training.catalogue.empty" })}</p>
      ) : shown.length === 0 ? (
        <NoMatch message={say({ key: "modules.training.catalogue.noMatch" })} onClear={clearAll} />
      ) : (
        byActivity(shown).map(({ activity, items }) => {
          const key = activity?.id ?? "unspecified";
          return (
            <section key={key} aria-labelledby={`${id}-${key}`} className="flex flex-col gap-1">
              <h2 id={`${id}-${key}`} className="text-text-muted px-1 text-sm font-semibold">
                {activity?.name ?? say({ key: "modules.training.activity.unspecified" })}
              </h2>
              <ul className="flex flex-col gap-1">
                {items.map((exercise) => (
                  <li key={exercise.id}>
                    {/* Active is a tinted card and a bolder name, never colour alone (aria-current
                        too). Full-contrast text on the tint: muted text is too faint on it. */}
                    <NavLink
                      {...linkTo(exercisePath(exercise.id))}
                      className={({ isActive }) =>
                        `flex flex-col rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text" : "text-text-muted hover:bg-accent-surface/50 hover:text-text"}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`text-text-strong ${isActive ? "font-bold" : "font-medium"}`}
                          >
                            {exercise.name}
                          </span>
                          <span className="flex flex-wrap gap-x-2 text-sm">
                            <span>{requirement(exercise.equipmentRequirement)}</span>
                            {exercise.origin === "private" && (
                              <span className="font-semibold">
                                {say({ key: "modules.training.catalogue.yours" })}
                              </span>
                            )}
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </nav>
  );
}
