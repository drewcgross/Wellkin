import {
  ButtonLink,
  GroupedList,
  NoMatch,
  PillToggle,
  ResultsCount,
  SearchField,
  TextLink,
  useFiltersOpen,
  useGroupDisclosure,
  useStartTaskHere,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { NavLink } from "react-router";
import { fittingExercises } from "../equipment-fit.ts";
import { useCatalogueView } from "./catalogue-view.ts";
import type { Available } from "./equipment-query.ts";
import { facetOptions, facetsOn, filterExercises } from "./exercise-filter.ts";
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
  /** The user's available equipment, which Fits my equipment keeps to. */
  available: Available;
}

/**
 * The exercise library as a compact catalogue browser in a panel: search by name and alternate
 * names, always on show; All or only the user's favourites, with Filters beside it, behind which
 * Fits my equipment leads the facets and Show retired (or, until the user has listed their
 * equipment, the way to list it: the Equipment tab is the way to it after); then the exercises
 * grouped by activity, each group collapsible (searching opens those with a match),
 * each exercise with its equipment, Yours if it is the user's own (and Retired, once retired),
 * and its own favourite star beside it. New exercise heads it. Every exercise is listed alike:
 * nothing suggests one is recommended or suitable. Over system exercises, in the Training
 * catalogue, what is the user's own (favourites, tags, equipment) is left out.
 */
export function ExerciseCatalogue({
  exercises: library,
  favourites,
  tags,
  available,
}: ExerciseCatalogueProps) {
  const say = useTrainingText();
  const scope = useExerciseScope();
  const startHere = useStartTaskHere({
    key: "modules.training.exercises.backToList",
  } satisfies TrainingText);
  const requirement = useRequirementText();
  const exercises = useMemo(() => withPersonalTags(library, tags, "exercises"), [library, tags]);
  const options = useMemo(() => facetOptions(exercises), [exercises]);
  const {
    search,
    facets,
    show,
    fits,
    retired,
    changeSearch,
    changeFacets,
    changeShow,
    changeFits,
    changeRetired,
    clearFilters,
    clearAll,
    linkTo,
  } = useCatalogueView(options);
  // Fits my equipment applies only once the list is set up; until then it offers setting it up.
  const fitting = fits && available.kind !== "notSetUp";
  const filtersOn = facetsOn(facets) + (retired ? 1 : 0) + (fitting ? 1 : 0);
  const filtersOpen = useFiltersOpen(filtersOn);
  // Kept here, mounted while an exercise opens and when nothing matches, so the groups survive both.
  const groups = useGroupDisclosure(search);
  const viewed =
    show === "favourites"
      ? exercises.filter((exercise) => favourites.includes(exercise.id))
      : exercises;
  const found = searchExercises(filterExercises(viewed, facets), search);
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
      className="card flex flex-col gap-2 p-3"
    >
      {/* New exercise stands apart from the discovery controls, which sit close as one group. */}
      <div className="flex flex-col gap-3">
        <div>
          <ButtonLink to={scope.newPath} state={startHere} variant="link">
            <Plus aria-hidden className="size-4" />
            {say({ key: "modules.training.new" })}
          </ButtonLink>
        </div>
        <div role="search" className="flex flex-col gap-2">
          <SearchField
            label={{ key: "modules.training.catalogue.search" } satisfies TrainingText}
            value={search}
            onChange={changeSearch}
          />
          {/* Offered with an empty list too: Show retired may be what fills it. */}
          <ExerciseFilters
            facets={facets}
            options={options}
            onChange={changeFacets}
            retired={retired}
            onRetiredChange={changeRetired}
            on={filtersOn}
            onClear={clearFilters}
            results={count}
            state={filtersOpen}
            lead={
              exercises.length > 0 &&
              !scope.system &&
              (available.kind === "notSetUp" ? (
                <TextLink to={EQUIPMENT_PATH}>
                  {say({ key: "modules.training.catalogue.listEquipment" })}
                </TextLink>
              ) : (
                <label className="flex min-h-11 items-center gap-2 font-semibold pointer-fine:min-h-8">
                  <input
                    type="checkbox"
                    className="accent-primary size-5 shrink-0"
                    checked={fits}
                    onChange={(event) => changeFits(event.target.checked)}
                  />
                  {say({ key: "modules.training.catalogue.fits" })}
                </label>
              ))
            }
            beside={
              exercises.length > 0 &&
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
                      label: {
                        key: "modules.training.catalogue.favourites",
                      } satisfies TrainingText,
                    },
                  ]}
                  value={show}
                  onChange={changeShow}
                />
              )
            }
          />
        </div>
      </div>
      <ResultsCount
        onClearFilters={filtersOn > 0 && !filtersOpen.inline ? clearFilters : undefined}
      >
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
        <GroupedList
          disclosure={groups}
          groups={byActivity(shown).map(({ activity, items }) => ({
            key: activity?.id ?? "unspecified",
            heading: activity?.name ?? say({ key: "modules.training.activity.unspecified" }),
            count: items.length,
            countLabel: say({
              key: "modules.training.catalogue.count",
              values: { count: items.length },
            }),
            children: items.map((exercise) => (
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
                {!scope.system && <FavouriteStar kind="exercise" item={exercise} />}
              </li>
            )),
          }))}
        />
      )}
    </nav>
  );
}
