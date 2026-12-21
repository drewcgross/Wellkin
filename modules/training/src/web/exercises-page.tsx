import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad } from "@wellkin/core/web";
import { useLocation, useParams } from "react-router";
import { ExerciseCatalogue } from "./exercise-catalogue.tsx";
import { ExerciseDetail } from "./exercise-detail.tsx";
import { exercisesQuery } from "./exercises-query.ts";
import { EXERCISES_PATH } from "./paths.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/**
 * The Exercises tab at `/training/exercises/:exercise`, a list and detail: the exercise library,
 * with the chosen exercise beside it. On a narrow page the two take turns, with All exercises the
 * way back. The library's search is kept in the view's history state, which the way back carries,
 * so it returns to the list as the user left it. A retired exercise is not listed but still opens.
 */
export function ExercisesPage() {
  const say = useTrainingText();
  const selected = useParams().exercise;
  const { search, state } = useLocation();
  const library = useQuery(exercisesQuery(useClient()));

  return (
    <PageLoad query={library}>
      {({ items }) => (
        <ListDetailLayout
          heading={{ key: "modules.training.exercises" } satisfies TrainingText}
          back={{
            to: { pathname: EXERCISES_PATH, search },
            state,
            label: { key: "modules.training.exercises.backToList" } satisfies TrainingText,
          }}
          list={<ExerciseCatalogue exercises={items} />}
          placeholder={<p>{say({ key: "modules.training.exercises.choose" })}</p>}
          detail={
            selected === undefined ? undefined : <ExerciseDetail key={selected} id={selected} />
          }
        />
      )}
    </PageLoad>
  );
}
