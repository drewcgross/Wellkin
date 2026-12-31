import { withMeanings } from "../../routine/adopted-meaning.ts";
import {
  exercisesIn,
  type RoutineStep,
  routineStepsInput,
} from "../../routine/routine-document.ts";
import { factsOf } from "../../routine/routine-facts.ts";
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

export type StoryRoutineFacts = Partial<
  Pick<Routine, "origin" | "level" | "description" | "note" | "retiredAt">
> & {
  name: string;
  steps: StepInput[];
};

/** The user's own routine unless `origin` says otherwise, of the boards' exercises. */
export const define = (facts: StoryRoutineFacts) => routineOf((id) => BY_ID.get(id), facts);

/** A routine of the exercises `exerciseBy` finds, with what the server works out of it. */
export function routineOf(
  exerciseBy: (id: string) => StoryExercise | undefined,
  { steps: sent, ...facts }: StoryRoutineFacts,
): StoryRoutine {
  const stored = withMeanings(
    routineStepsInput.parse(sent),
    ({ exerciseId }) => exerciseBy(exerciseId)?.meaning,
  );
  const used = new Set(exercisesIn(stored).map(({ exerciseId }) => exerciseId));
  const exercises = [...used].flatMap((id) => exerciseBy(id) ?? []);
  const activities = new Map(
    exercises.flatMap(({ activityCategory }) =>
      activityCategory ? [[activityCategory.id, activityCategory] as const] : [],
    ),
  );
  const ready = isReady({ name: facts.name, steps: stored });
  const shared: Omit<RoutineSummary, "group"> = {
    id: idOf("002", ++routines),
    origin: "private",
    level: null,
    retiredAt: null,
    ...facts,
    ready,
    activityCategories: [...activities.values()],
    ...factsOf(stored, exerciseBy),
  };
  return {
    full: {
      description: null,
      note: null,
      ...shared,
      steps: stored,
      exercises: exercises.map(
        ({ muscleGroups: _muscles, meaning: _meaning, ...exercise }) => exercise,
      ),
      version: 1,
      createdAt: "2026-12-01T08:00:00.000Z",
      updatedAt: "2026-12-01T08:00:00.000Z",
    },
    summary: {
      ...shared,
      group: groupOf({ steps: stored, ready }, exerciseBy),
    },
  };
}
