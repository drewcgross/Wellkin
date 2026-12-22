import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad, type PageQuery } from "@wellkin/core/web";
import { useLocation, useParams, useSearchParams } from "react-router";
import { ExerciseCatalogue } from "./exercise-catalogue.tsx";
import { availableEquipmentQuery } from "./equipment-query.ts";
import { ExerciseDetail } from "./exercise-detail.tsx";
import { exercisesQuery } from "./exercises-query.ts";
import { FavouriteAnnouncer } from "./favourite-toggle.tsx";
import { favouritesQuery } from "./favourites-query.ts";
import { personalTagsQuery } from "./personal-tags-query.ts";
import { EXERCISES_PATH } from "./paths.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/** The address's query parameter that lists the user's retired exercises too. */
const SHOW_RETIRED = "retired";

/**
 * The Exercises tab at `/training/exercises/:exercise`, a list and detail: the exercise library,
 * with the chosen exercise beside it. On a narrow page the two take turns, with All exercises the
 * way back. The library's search is kept in the view's history state, which the way back carries,
 * so it returns to the list as the user left it. A retired exercise is not listed but still opens;
 * Show retired, kept in the address, lists the user's own retired exercises too. The user's
 * favourites, personal tags and available equipment load with the library, as the list marks
 * favourites, can show only them or only the exercises that fit the equipment, and filters by tag.
 */
export function ExercisesPage() {
  const say = useTrainingText();
  const selected = useParams().exercise;
  const { search, state } = useLocation();
  const [params, setParams] = useSearchParams();
  const showRetired = params.get(SHOW_RETIRED) === "1";
  const changeShowRetired = (show: boolean) => {
    const next = new URLSearchParams(params);
    if (show) next.set(SHOW_RETIRED, "1");
    else next.delete(SHOW_RETIRED);
    // Replaces the entry and keeps its state, the library's search with it.
    setParams(next, { replace: true, state });
  };
  const client = useClient();
  // Each its own observer, so Show retired keeps the library in place while the others load.
  const listed = useQuery(exercisesQuery(client, showRetired));
  const marked = useQuery(favouritesQuery(client));
  const tagged = useQuery(personalTagsQuery(client));
  const equipment = useQuery(availableEquipmentQuery(client));
  const loads = [listed, marked, tagged, equipment];
  const refetch = () => Promise.all(loads.map((load) => load.refetch()));
  const page: PageQuery<{
    library: NonNullable<typeof listed.data>;
    favourites: NonNullable<typeof marked.data>;
    tags: NonNullable<typeof tagged.data>;
    available: NonNullable<typeof equipment.data>["available"];
  }> =
    listed.isSuccess && marked.isSuccess && tagged.isSuccess && equipment.isSuccess
      ? {
          status: "success",
          data: {
            library: listed.data,
            favourites: marked.data,
            tags: tagged.data,
            available: equipment.data.available,
          },
          refetch,
        }
      : { status: loads.some((load) => load.isError) ? "error" : "pending", refetch };

  return (
    <PageLoad query={page}>
      {({ library, favourites, tags, available }) => (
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
                showRetired={showRetired}
                onShowRetiredChange={changeShowRetired}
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
