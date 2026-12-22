import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad } from "@wellkin/core/web";
import { useLocation, useParams, useSearchParams } from "react-router";
import { EditExercisePage } from "../edit-exercise-page.tsx";
import { ExerciseCatalogue } from "../exercise-catalogue.tsx";
import { ExerciseDetail } from "../exercise-detail.tsx";
import { SystemExercises } from "../exercise-scope.tsx";
import { systemExercisesQuery } from "../exercises-query.ts";
import { NewExercisePage } from "../new-exercise-page.tsx";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { ADMINISTRATION_EXERCISES_PATH } from "./paths.ts";

// The Training catalogue's Exercises tab: the library's list and detail and the exercise editor,
// over Wellkin's system exercises (ADR 0012).

/** The address's query parameter that lists retired system exercises too. */
const SHOW_RETIRED = "retired";

/** No one's equipment: the Training catalogue lists exercises, never whether they fit. */
const NOT_SET_UP = { kind: "notSetUp" } as const;

/**
 * Exercises at `/training/administration/exercises/:exercise`: every system exercise, grouped
 * and searched as the library is, with the chosen one beside them to edit, retire or restore, and
 * New exercise at the head. Show retired, kept in the address, lists retired ones too.
 */
export function SystemExercisesTab() {
  return (
    <SystemExercises>
      <SystemExercisesPage />
    </SystemExercises>
  );
}

function SystemExercisesPage() {
  const say = useTrainingText();
  const selected = useParams().exercise;
  const { search, state } = useLocation();
  const [params, setParams] = useSearchParams();
  const showRetired = params.get(SHOW_RETIRED) === "1";
  const changeShowRetired = (show: boolean) => {
    const next = new URLSearchParams(params);
    if (show) next.set(SHOW_RETIRED, "1");
    else next.delete(SHOW_RETIRED);
    setParams(next, { replace: true, state });
  };
  const listed = useQuery(systemExercisesQuery(useClient(), showRetired));
  return (
    <PageLoad query={listed}>
      {(library) => (
        <ListDetailLayout
          heading={{ key: "modules.training.exercises" } satisfies TrainingText}
          back={{
            to: { pathname: ADMINISTRATION_EXERCISES_PATH, search },
            state,
            label: { key: "modules.training.exercises.backToList" } satisfies TrainingText,
          }}
          list={
            <ExerciseCatalogue
              exercises={library.items}
              favourites={[]}
              tags={[]}
              showRetired={showRetired}
              onShowRetiredChange={changeShowRetired}
              available={NOT_SET_UP}
            />
          }
          placeholder={<p>{say({ key: "modules.training.administration.exercises.choose" })}</p>}
          detail={
            selected === undefined ? undefined : <ExerciseDetail key={selected} id={selected} />
          }
        />
      )}
    </PageLoad>
  );
}

/** New exercise in the Training catalogue: a system exercise. */
export function NewSystemExercisePage() {
  return (
    <SystemExercises>
      <NewExercisePage />
    </SystemExercises>
  );
}

/** Edit exercise in the Training catalogue: a system exercise. */
export function EditSystemExercisePage() {
  return (
    <SystemExercises>
      <EditExercisePage />
    </SystemExercises>
  );
}
