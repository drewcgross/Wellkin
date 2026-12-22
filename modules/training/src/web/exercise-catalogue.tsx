import {
  ButtonLink,
  NoMatch,
  PillToggle,
  ResultsCount,
  SearchField,
  TextLink,
  useStartTaskHere,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId, useMemo } from "react";
import { NavLink } from "react-router";
import { fittingExercises } from "../equipment-fit.ts";
import { useCatalogueView } from "./catalogue-view.ts";
import type { Available } from "./equipment-query.ts";
import { facetOptions, facetsOn, filterExercises, NO_FACETS } from "./exercise-filter.ts";
import { ExerciseFilters } from "./exercise-filters.tsx";
import { byActivity, searchExercises } from "./exercise-search.ts";
import type { ExerciseSummary } from "./exercises-query.ts";
import { useExerciseScope } from "./exercise-scope.tsx";
import { FavouriteStar } from "./favourite-toggle.tsx";
import { type PersonalTag, withPersonalTags } from "./personal-tags-query.ts";
import { EQUIPMENT_PATH } from "./paths.ts";
import { useRequirementText } from "./requirement-text.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

export interface ExerciseCatalogueProps {
  /** The library, in library order. */
  exercises: readonly ExerciseSummary[];
  /** The ids of the user's favourite exercises. */
  favourites: readonly string[];
  /** The user's personal tags, which the tag facet offers. */
  tags: readonly PersonalTag[];
  /** The user's retired exercises are listed too. */
  showRetired: boolean;
  onShowRetiredChange: (show: boolean) => void;
  /** The user's available equipment, which Fits my equipment keeps to. */
  available: Available;
}

/**
 * The exercise library as a compact catalogue browser in a panel: search by name and alternate
 * names, always on show, with Show retired; All or only the user's favourites, with the facets
 * behind Filters beside it, and Fits my equipment in the open; then the exercises grouped by
 * activity, each with its equipment, Yours if it is the user's own (and Retired, once retired),
 * and its own favourite star beside it. New exercise heads it. Every exercise is listed alike:
 * nothing suggests one is recommended or suitable. Over system exercises, in the Training
 * catalogue, what is the user's own (favourites, tags, equipment) is left out.
 */
export function ExerciseCatalogue({
  exercises: library,
  favourites,
  tags,
  showRetired,
  onShowRetiredChange,
  available,
}: ExerciseCatalogueProps) {
  const say = useTrainingText();
  const scope = useExerciseScope();
  const startHere = useStartTaskHere({
    key: "modules.training.exercises.backToList",
  } satisfies TrainingText);
  const requirement = useRequirementText();
  const id = useId();
  const exercises = useMemo(() => withPersonalTags(library, tags), [library, tags]);
  const options = useMemo(() => facetOptions(exercises), [exercises]);
  const {
    search,
    facets,
    show,
    fits,
    changeSearch,
    changeFacets,
    changeShow,
    changeFits,
    clearAll,
    linkTo,
  } = useCatalogueView(options);
  const filtered = facetsOn(facets) > 0;
  const viewed =
    show === "favourites"
      ? exercises.filter((exercise) => favourites.includes(exercise.id))
      : exercises;
  const found = searchExercises(filterExercises(viewed, facets), search);
  // Fits my equipment applies only once the list is set up; until then it offers setting it up.
  const fitting = fits && available.kind !== "notSetUp";
  const { fitting: fitted, hiddenUnknown } = fittingExercises(found, available);
  const shown = fitting ? fitted : found;
  const count = say(
    fitting && hiddenUnknown > 0
      ? {
          key: "modules.training.catalogue.countFitting",
          values: { count: shown.length, hidden: hiddenUnknown },
        }
      : { key: "modules.training.catalogue.count", values: { count: shown.length } },
  );

  return (
    <nav
      aria-label={say({ key: "modules.training.exercises" })}
      className="card flex flex-col gap-4 p-3"
    >
      <div>
        <ButtonLink to={scope.newPath} state={startHere} variant="link">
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
      {exercises.length > 0 && (
        <ExerciseFilters
          facets={facets}
          options={options}
          onChange={changeFacets}
          results={count}
          beside={
            !scope.system && (
              <PillToggle
                label={{ key: "modules.training.catalogue.show" } satisfies TrainingText}
                options={[
                  {
                    value: "all",
                    label: { key: "modules.training.catalogue.all" } satisfies TrainingText,
                  },
                  {
                    value: "favourites",
                    label: { key: "modules.training.catalogue.favourites" } satisfies TrainingText,
                  },
                ]}
                value={show}
                onChange={changeShow}
              />
            )
          }
        />
      )}
      {exercises.length > 0 && !scope.system && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 px-1">
          {available.kind === "notSetUp" ? (
            <TextLink to={EQUIPMENT_PATH}>
              {say({ key: "modules.training.catalogue.listEquipment" })}
            </TextLink>
          ) : (
            <>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  className="accent-primary size-5 shrink-0"
                  checked={fits}
                  onChange={(event) => changeFits(event.target.checked)}
                />
                {say({ key: "modules.training.catalogue.fits" })}
              </label>
              <TextLink to={EQUIPMENT_PATH} className="text-sm">
                {say({ key: "modules.training.catalogue.yourEquipment" })}
              </TextLink>
            </>
          )}
        </div>
      )}
      <ResultsCount onClearFilters={filtered ? () => changeFacets(NO_FACETS) : undefined}>
        {count}
      </ResultsCount>
      {exercises.length === 0 ? (
        <p className="text-text-muted px-1">{say({ key: "modules.training.catalogue.empty" })}</p>
      ) : viewed.length === 0 ? (
        <p className="text-text-muted px-1">
          {say({ key: "modules.training.catalogue.noFavourites" })}
        </p>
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
                  <li key={exercise.id} className="flex items-center gap-1">
                    {/* Active is a tinted card and a bolder name, never colour alone (aria-current
                        too). Full-contrast text on the tint: muted text is too faint on it. */}
                    <NavLink
                      {...linkTo(scope.exercisePath(exercise.id))}
                      className={({ isActive }) =>
                        `flex min-w-0 flex-1 flex-col rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text" : "text-text-muted hover:bg-accent-surface/50 hover:text-text"}`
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
                    {!scope.system && <FavouriteStar exercise={exercise} />}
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
