import {
  ButtonLink,
  NoMatch,
  ResultsCount,
  SearchField,
  useStartTaskHere,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId } from "react";
import { NavLink } from "react-router";
import { useCatalogueView } from "./catalogue-view.ts";
import { byActivity, searchExercises } from "./exercise-search.ts";
import type { ExerciseSummary } from "./exercises-query.ts";
import { exercisePath, NEW_EXERCISE_PATH } from "./paths.ts";
import { useRequirementText } from "./requirement-text.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

export interface ExerciseCatalogueProps {
  /** The library, in library order. */
  exercises: readonly ExerciseSummary[];
  /** The user's retired exercises are listed too. */
  showRetired: boolean;
  onShowRetiredChange: (show: boolean) => void;
}

/**
 * The exercise library as a compact catalogue browser in a panel: search by name and alternate
 * names, always on show, with Show retired beside it, then the exercises grouped by activity,
 * each with its equipment and, if it is the user's own, Yours (and Retired, once retired). New
 * exercise heads it. Every exercise is listed alike: nothing suggests one is
 * recommended or suitable.
 */
export function ExerciseCatalogue({
  exercises,
  showRetired,
  onShowRetiredChange,
}: ExerciseCatalogueProps) {
  const say = useTrainingText();
  const startHere = useStartTaskHere({
    key: "modules.training.exercises.backToList",
  } satisfies TrainingText);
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
      <div>
        <ButtonLink to={NEW_EXERCISE_PATH} state={startHere} variant="link">
          <Plus aria-hidden className="size-4" />
          {say({ key: "modules.training.new" })}
        </ButtonLink>
      </div>
      <div role="search" className="flex flex-col gap-1">
        <SearchField
          label={{ key: "modules.training.catalogue.search" } satisfies TrainingText}
          value={search}
          onChange={changeSearch}
        />
        <label className="text-text-muted flex min-h-11 items-center gap-3 px-1 text-sm">
          <input
            type="checkbox"
            className="accent-primary size-4"
            checked={showRetired}
            onChange={(event) => onShowRetiredChange(event.target.checked)}
          />
          {say({ key: "modules.training.catalogue.showRetired" })}
        </label>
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
                            {exercise.retiredAt !== null && (
                              <span className="font-semibold">
                                {say({ key: "modules.training.detail.retired" })}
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
