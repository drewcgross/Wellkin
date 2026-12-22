import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad } from "@wellkin/core/web";
import { useLocation, useParams } from "react-router";
import { ExerciseCatalogue } from "./exercise-catalogue.tsx";
import { ExerciseDetail } from "./exercise-detail.tsx";
import { exercisesQuery } from "./exercises-query.ts";
import { FavouriteAnnouncer } from "./favourite-toggle.tsx";
import { favouritesQuery } from "./favourites-query.ts";
import { personalTagsQuery } from "./personal-tags-query.ts";
import { EXERCISES_PATH } from "./paths.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/**
 * The Exercises tab at `/training/exercises/:exercise`, a list and detail: the exercise library,
 * with the chosen exercise beside it. On a narrow page the two take turns, with All exercises the
 * way back. The library's search is kept in the view's history state, which the way back carries,
 * so it returns to the list as the user left it. A retired exercise is not listed but still opens.
 * The user's favourites and personal tags load with the library, as the list marks favourites,
 * can show only them, and filters by tag.
 */
export function ExercisesPage() {
  const say = useTrainingText();
  const selected = useParams().exercise;
  const { search, state } = useLocation();
  const client = useClient();
  const page = useQueries({
    queries: [exercisesQuery(client), favouritesQuery(client), personalTagsQuery(client)],
    combine: ([library, favourites, tags]) => ({
      ...(library.isSuccess && favourites.isSuccess && tags.isSuccess
        ? {
            status: "success" as const,
            data: { library: library.data, favourites: favourites.data, tags: tags.data },
          }
        : {
            status:
              library.isError || favourites.isError || tags.isError
                ? ("error" as const)
                : ("pending" as const),
          }),
      refetch: () => Promise.all([library.refetch(), favourites.refetch(), tags.refetch()]),
    }),
  });

  return (
    <PageLoad query={page}>
      {({ library, favourites, tags }) => (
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
                tags={tags.tags}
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
