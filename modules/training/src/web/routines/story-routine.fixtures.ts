import { withMeanings } from "../../routine/adopted-meaning.ts";
import {
  exercisesIn,
  type RoutineStep,
  routineStepsInput,
} from "../../routine/routine-document.ts";
import { groupOf } from "../../routine/routine-group.ts";
import { isReady } from "../../routine/routine-readiness.ts";
import { type StepInput, stepBuilder } from "../../seed/routine-steps.ts";
import type { Routine, RoutineSummary } from "./routines-query.ts";
import { EXERCISE, type StoryExercise } from "./story-exercises.fixtures.ts";

/** A routine in a story: in full, and as the list shows it. */
export interface StoryRoutine {
  full: Omit<Routine, "steps"> & { steps: RoutineStep[] };
  summary: RoutineSummary;
}

const BY_ID = new Map<string, StoryExercise>(Object.values(EXERCISE).map((one) => [one.id, one]));

let steps = 0;
let routines = 0;
const idOf = (kind: string, count: number) =>
  `01963d40-0000-7000-8${kind}-${String(count).padStart(12, "0")}`;

export const build = stepBuilder(() => idOf("001", ++steps));

/** The user's own routine unless `origin` says otherwise, with what the server works out of it. */
export function define({
  steps: sent,
  ...facts
}: Partial<Pick<Routine, "origin" | "level" | "description" | "note">> & {
  name: string;
  steps: StepInput[];
}): StoryRoutine {
  const stored = withMeanings(
    routineStepsInput.parse(sent),
    ({ exerciseId }) => BY_ID.get(exerciseId)?.meaning,
  );
  const used = new Set(exercisesIn(stored).map(({ exerciseId }) => exerciseId));
  const exercises = [...used].flatMap((id) => BY_ID.get(id) ?? []);
  const activities = new Map(
    exercises.flatMap(({ activityCategory }) =>
      activityCategory ? [[activityCategory.id, activityCategory] as const] : [],
    ),
  );
  const ready = isReady({ name: facts.name, steps: stored });
  const both = {
    id: idOf("002", ++routines),
    origin: "private",
    level: null,
    ...facts,
    ready,
  } as const;
  const activityCategories = [...activities.values()];
  return {
    full: {
      description: null,
      note: null,
      ...both,
      activityCategories,
      steps: stored,
      exercises: exercises.map(
        ({ primaryMuscleGroups: _muscles, meaning: _meaning, ...exercise }) => exercise,
      ),
      retiredAt: null,
      version: 1,
      createdAt: "2026-12-01T08:00:00.000Z",
      updatedAt: "2026-12-01T08:00:00.000Z",
    },
    summary: {
      id: both.id,
      name: both.name,
      origin: both.origin,
      level: both.level,
      ready,
      activityCategories,
      group: groupOf({ steps: stored, ready }, (id) => BY_ID.get(id)),
    },
  };
}
