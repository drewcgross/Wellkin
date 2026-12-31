import {
  AddAction,
  Button,
  GroupedList,
  NoMatch,
  PageLoad,
  PillToggle,
  ResultsCount,
  SearchField,
  useGroupDisclosure,
} from "@wellkin/core/web";
import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Check } from "lucide-react";
import { useState } from "react";
import { isNumbered } from "../../../routine/routine-readiness.ts";
import { byActivity, searchExercises } from "../../exercise-search.ts";
import { type ExerciseSummary, exercisesQuery } from "../../exercises-query.ts";
import { FavouriteAnnouncer, FavouriteStar } from "../../favourite-toggle.tsx";
import { favouritesQuery } from "../../favourites-query.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { SPACE } from "../step-parts.tsx";
import { useEditor } from "./editor-context.ts";
import type { Destination } from "./step-operations.ts";

/** How many of a group show at first; the rest wait behind Show more. */
const FIRST = 16;

const VIEWS = [
  { value: "all", label: { key: "modules.training.catalogue.all" } },
  { value: "favourites", label: { key: "modules.training.catalogue.favourites" } },
] as const satisfies readonly { value: string; label: TrainingText }[];

export interface ExerciseLibraryProps {
  /** Where an exercise is added. */
  destination: Destination;
  onAddToEnd: () => void;
  /** The exercises the routine has already. */
  used: ReadonlySet<string>;
  onAdd: (exercise: ExerciseSummary) => void;
  /** How its search stays in view as the list scrolls, in the panel or sheet it is in. */
  headerClassName: string;
}

/** The exercise library, to add from: where to, a search, and every exercise by activity. */
export function ExerciseLibrary({ headerClassName, ...props }: ExerciseLibraryProps) {
  const client = useClient();
  const [search, setSearch] = useState("");
  const [exercises, favourites] = useQueries({
    queries: [exercisesQuery(client), favouritesQuery(client)],
  });
  const isLoaded = exercises.data !== undefined && favourites.data !== undefined;
  return (
    <div className="flex flex-col gap-3">
      <div
        className={`bg-surface border-border sticky z-1 flex flex-col gap-3 border-b ${headerClassName}`}
      >
        <AddingTo destination={props.destination} onAddToEnd={props.onAddToEnd} />
        <SearchField
          label={{ key: "modules.training.catalogue.search" } satisfies TrainingText}
          value={search}
          onChange={setSearch}
        />
      </div>
      <PageLoad
        query={{
          ...(isLoaded
            ? {
                status: "success",
                data: { exercises: exercises.data.items, favourites: favourites.data.exercises },
              }
            : { status: exercises.isError || favourites.isError ? "error" : "pending" }),
          refetch: () => Promise.all([exercises.refetch(), favourites.refetch()]),
        }}
      >
        {(loaded) => <Results search={search} onSearch={setSearch} {...props} {...loaded} />}
      </PageLoad>
      <FavouriteAnnouncer kind="exercise" />
    </div>
  );
}

function AddingTo({
  destination,
  onAddToEnd,
}: Pick<ExerciseLibraryProps, "destination" | "onAddToEnd">) {
  const say = useTrainingText();
  const { draft, nameOf } = useEditor();
  const at =
    destination.kind === "after"
      ? draft.steps.findIndex(({ id }) => id === destination.stepId)
      : -1;
  const step = draft.steps[at];
  const place = (): TrainingText => {
    if (step === undefined) return { key: "modules.training.routines.editor.library.end" };
    if (!isNumbered(step)) {
      return {
        key: "modules.training.routines.editor.library.afterStep",
        values: { name: nameOf(step) },
      };
    }
    const number = draft.steps.slice(0, at + 1).filter(isNumbered).length;
    return {
      key: "modules.training.routines.editor.library.after",
      values: { number: String(number), name: nameOf(step) },
    };
  };
  return (
    <div className="bg-accent-surface border-accent-border text-text flex min-h-11 flex-wrap items-center justify-between gap-x-3 rounded-lg border ps-4 pe-3">
      <p role="status" className="min-w-0 [overflow-wrap:anywhere]">
        {say({ key: "modules.training.routines.editor.library.addingTo" })}
        {SPACE}
        <strong className="font-bold">{say(place())}</strong>
      </p>
      {step !== undefined && (
        <Button variant="link" className="text-primary-hover" onClick={onAddToEnd}>
          {say({ key: "modules.training.routines.editor.library.addToEnd" })}
        </Button>
      )}
    </div>
  );
}

const keyOf = (activity: { id: string } | null) => activity?.id ?? "unspecified";

function Results({
  exercises,
  favourites,
  search,
  onSearch,
  used,
  onAdd,
}: Pick<ExerciseLibraryProps, "used" | "onAdd"> & {
  exercises: readonly ExerciseSummary[];
  favourites: readonly string[];
  search: string;
  onSearch: (search: string) => void;
}) {
  const say = useTrainingText();
  const [show, setShow] = useState<"all" | "favourites">("all");
  const [whole, setWhole] = useState<ReadonlySet<string>>(new Set());
  const viewed =
    show === "favourites" ? exercises.filter(({ id }) => favourites.includes(id)) : exercises;
  const shown = searchExercises(viewed, search);
  const groups = byActivity(shown);
  const [top] = byActivity(viewed);
  // One group open at first, so every other's heading is in reach.
  const disclosure = useGroupDisclosure(
    search,
    (key) => top !== undefined && key === keyOf(top.activity),
  );
  const count = (items: number) =>
    say({ key: "modules.training.catalogue.count", values: { count: items } });
  return (
    <>
      <PillToggle
        label={{ key: "modules.training.catalogue.show" } satisfies TrainingText}
        options={VIEWS}
        value={show}
        onChange={setShow}
      />
      <ResultsCount>{count(shown.length)}</ResultsCount>
      {viewed.length === 0 ? (
        <p className="text-text-muted">
          {say({
            key:
              show === "favourites"
                ? "modules.training.catalogue.noFavourites"
                : "modules.training.catalogue.empty",
          })}
        </p>
      ) : shown.length === 0 ? (
        <NoMatch
          message={say({ key: "modules.training.catalogue.noMatch" })}
          onClear={() => onSearch("")}
        />
      ) : (
        <GroupedList
          inPanel
          disclosure={disclosure}
          groups={groups.map(({ activity, items }) => {
            const key = keyOf(activity);
            const listed = whole.has(key) || search.trim() !== "" ? items : items.slice(0, FIRST);
            const more = items.length - listed.length;
            return {
              key,
              heading: activity?.name ?? say({ key: "modules.training.activity.unspecified" }),
              count: items.length,
              countLabel: count(items.length),
              children: (
                <>
                  {listed.map((exercise) => (
                    <Row
                      key={exercise.id}
                      exercise={exercise}
                      isUsed={used.has(exercise.id)}
                      onAdd={() => onAdd(exercise)}
                    />
                  ))}
                  {more > 0 && (
                    <li className="px-2">
                      <Button
                        variant="link"
                        onClick={() => setWhole((was) => new Set([...was, key]))}
                      >
                        {say({ key: "modules.training.routines.showMore" })}
                        <span className="font-normal">
                          {say({
                            key: "modules.training.routines.editor.library.showMore.count",
                            values: { count: String(more) },
                          })}
                        </span>
                      </Button>
                    </li>
                  )}
                </>
              ),
            };
          })}
        />
      )}
    </>
  );
}

function Row({
  exercise,
  isUsed,
  onAdd,
}: {
  exercise: ExerciseSummary;
  isUsed: boolean;
  onAdd: () => void;
}) {
  const say = useTrainingText();
  return (
    <li className="hover:bg-accent-surface flex items-center rounded-md px-2">
      <div className="flex min-h-12 min-w-0 flex-1 flex-col justify-center">
        <span className="text-text-strong font-medium [overflow-wrap:anywhere]">
          {exercise.name}
        </span>
        {isUsed && (
          <span className="inline-flex items-center gap-1 text-sm">
            <Check aria-hidden className="text-success size-3.5" />
            {say({ key: "modules.training.routines.editor.library.inRoutine" })}
          </span>
        )}
      </div>
      <FavouriteStar kind="exercise" item={exercise} />
      <AddAction
        iconOnly
        label={
          {
            key: "modules.training.routines.editor.library.add",
            values: { name: exercise.name },
          } satisfies TrainingText
        }
        tooltip={{ key: "modules.training.routines.editor.library.addThis" } satisfies TrainingText}
        className="hover:not-disabled:bg-primary hover:not-disabled:text-on-primary size-11 justify-center rounded-lg"
        onClick={onAdd}
      />
    </li>
  );
}
