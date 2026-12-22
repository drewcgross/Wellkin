import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad } from "@wellkin/core/web";
import { useLocation, useParams } from "react-router";
import { ExerciseCatalogue } from "./exercise-catalogue.tsx";
import { availableEquipmentQuery } from "./equipment-query.ts";
import { ExerciseDetail } from "./exercise-detail.tsx";
import { exercisesQuery } from "./exercises-query.ts";
import { FavouriteAnnouncer } from "./favourite-toggle.tsx";
import { favouritesQuery } from "./favourites-query.ts";
import { EXERCISES_PATH } from "./paths.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/**
 * The Exercises tab at `/training/exercises/:exercise`, a list and detail: the exercise library,
 * with the chosen exercise beside it. On a narrow page the two take turns, with All exercises the
 * way back. The library's search is kept in the view's history state, which the way back carries,
 * so it returns to the list as the user left it. A retired exercise is not listed but still opens.
 * The user's favourites and available equipment load with the library, as the list marks
 * favourites and can show only them, or only the exercises that fit the equipment.
 */
export function ExercisesPage() {
  const say = useTrainingText();
  const selected = useParams().exercise;
  const { search, state } = useLocation();
  const client = useClient();
  const page = useQueries({
    queries: [exercisesQuery(client), favouritesQuery(client), availableEquipmentQuery(client)],
    combine: ([library, favourites, equipment]) => ({
      ...(library.isSuccess && favourites.isSuccess && equipment.isSuccess
        ? {
            status: "success" as const,
            data: {
              library: library.data,
              favourites: favourites.data,
              available: equipment.data.available,
            },
          }
        : {
            status:
              library.isError || favourites.isError || equipment.isError
                ? ("error" as const)
                : ("pending" as const),
          }),
      refetch: () => Promise.all([library.refetch(), favourites.refetch(), equipment.refetch()]),
    }),
  });

  return (
    <PageLoad query={page}>
      {({ library, favourites, available }) => (
        <>
          <ListDetailLayout
            heading={{ key: "modules.training.exercises" } satisfies TrainingText}
            back={{
              to: { pathname: EXERCISES_PATH, search },
              state,
              label: { key: "modules.training.exercises.backToList" } satisfies TrainingText,
            }}
            list={
              <ExerciseCatalogue
                exercises={library.items}
                favourites={favourites.exercises}
                available={available}
              />
            }
            placeholder={<p>{say({ key: "modules.training.exercises.choose" })}</p>}
            detail={
              selected === undefined ? undefined : <ExerciseDetail key={selected} id={selected} />
            }
          />
          <FavouriteAnnouncer />
        </>
      )}
    </PageLoad>
  );
}
