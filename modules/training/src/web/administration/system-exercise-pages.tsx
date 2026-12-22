import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad } from "@wellkin/core/web";
import { useLocation, useParams } from "react-router";
import { retiredOfAddress } from "../catalogue-address.ts";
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

/** No one's equipment: the Training catalogue lists exercises, never whether they fit. */
const NOT_SET_UP = { kind: "notSetUp" } as const;

/**
 * Exercises at `/training/administration/exercises/:exercise`: every system exercise, grouped
 * and searched as the library is, with the chosen one beside them to edit, retire or restore, and
 * New exercise at the head. Show retired, behind Filters and kept in the address, lists retired
 * ones too.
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
  const showRetired = retiredOfAddress(search);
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
