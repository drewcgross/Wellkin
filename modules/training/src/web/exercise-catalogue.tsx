import { NoMatch, ResultsCount, SearchField } from "@wellkin/core/web";
import { useId } from "react";
import { NavLink } from "react-router";
import { useCatalogueView } from "./catalogue-view.ts";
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
 * names, always on show, then the exercises grouped by activity, each with its equipment and, if
 * it is the user's own, Yours. Every exercise is listed alike: nothing suggests one is
 * recommended or suitable.
 */
export function ExerciseCatalogue({ exercises }: ExerciseCatalogueProps) {
  const say = useTrainingText();
  const requirement = useRequirementText();
  const id = useId();
  const { search, changeSearch, linkTo } = useCatalogueView();
  const shown = searchExercises(exercises, search);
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
      <ResultsCount>{count}</ResultsCount>
      {exercises.length === 0 ? (
        <p className="text-text-muted px-1">{say({ key: "modules.training.catalogue.empty" })}</p>
      ) : shown.length === 0 ? (
        // The search clears from inside its box; with no filters yet, there is nothing else to reset.
        <NoMatch message={say({ key: "modules.training.catalogue.noMatch" })} />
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
