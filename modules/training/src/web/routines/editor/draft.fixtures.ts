import { isDeepStrictEqual } from "node:util";
import type { AdoptedMeaning } from "../../../routine/routine-document.ts";
import {
  type RoutineStep,
  routineStepsInput,
  StepKind,
} from "../../../routine/routine-document.ts";
import { withMeanings } from "../../../routine/adopted-meaning.ts";
import { type StepInput, stepBuilder } from "../../../seed/routine-steps.ts";
import { DistanceScale, Laterality, LoadBasis } from "../../../vocabulary/exercise-terms.ts";
import { EMPTY_DRAFT, type RoutineDraft } from "./routine-draft.ts";
import type { AdoptedExercise } from "./step-operations.ts";
import type { DraftExercise, DraftStep } from "./draft-steps.ts";

// Drafts for the tests of the editor's logic, with no server or story data behind them.

const idOf = (kind: string, count: number) =>
  `01963d40-0000-7000-8${kind}-${String(count).padStart(12, "0")}`;

let saved = 0;
export const build = stepBuilder(() => idOf("101", ++saved));

let added = 0;
/** Ids for what a test adds. */
export const nextId = () => idOf("102", ++added);

const exercise = (count: number, performanceFields: string[]): AdoptedExercise => ({
  id: idOf("103", count),
  version: 4,
  performanceFields,
  laterality: Laterality.Bilateral,
  loadBasis: performanceFields.includes("load") ? LoadBasis.Total : null,
  distanceScale: performanceFields.includes("distance") ? DistanceScale.Long : null,
});

export const SQUAT = exercise(1, ["repetitions", "load", "reps-in-reserve"]);
export const PLANK = exercise(2, ["hold", "reps-in-reserve"]);
export const BIRD_DOG = exercise(3, ["repetitions", "hold", "reps-in-reserve"]);
export const RUN = exercise(4, ["duration", "distance"]);

const MEANINGS = new Map<string, AdoptedMeaning>(
  [SQUAT, PLANK, BIRD_DOG, RUN].map(({ id, version: _version, ...meaning }) => [id, meaning]),
);

/** The API leaves out what isn't stated, never sending it as `undefined`. */
const isRead = (steps: RoutineStep[]): steps is DraftStep[] =>
  isDeepStrictEqual(steps, JSON.parse(JSON.stringify(steps)));

/** `steps` as they are stored and read. */
export const stored = (...steps: StepInput[]): DraftStep[] => {
  const read = withMeanings(routineStepsInput.parse(steps), ({ exerciseId }) =>
    MEANINGS.get(exerciseId),
  );
  if (!isRead(read)) throw new Error("A step states an undefined value");
  return read;
};

/** The one exercise step `step`, as it is stored. */
export const storedStep = (step: StepInput): DraftExercise => {
  const [only] = stored(step);
  return asExercise(only);
};

/** `step`, which the test knows is an exercise's. */
export function asExercise(step: DraftStep | undefined): DraftExercise {
  if (step?.kind !== StepKind.Exercise) throw new Error("Not an exercise step");
  return step;
}

/** The id at `index` of a list of steps or sets. */
export function idAt(list: readonly { id: string }[], index: number): string {
  const found = list[index];
  if (found === undefined) throw new Error(`Nothing at ${index}`);
  return found.id;
}

/** A saved, named routine of `steps`. */
export const draftWith = (...steps: StepInput[]): RoutineDraft => ({
  ...EMPTY_DRAFT,
  name: "Leg day",
  steps: stored(...steps),
});
