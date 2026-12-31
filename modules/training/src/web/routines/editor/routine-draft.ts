import type { Capabilities } from "@wellkin/client";
import { exercisesIn, type RoutineLevel, StepKind } from "../../../routine/routine-document.ts";
import { same } from "../../../routine/set-summary.ts";
import type { Routine } from "../routines-query.ts";
import type { Aim } from "./set-aim.ts";
import type { DraftStep } from "./draft-steps.ts";

// A routine as its editor holds it before it is saved. The steps are the stored document's own,
// of every kind, so a kind the editor can't change yet is sent back exactly as it was read.

export interface RoutineDraft {
  name: string;
  level: RoutineLevel | null;
  description: string;
  note: string;
  steps: readonly DraftStep[];
  /** The version each exercise was shown with, by step id: only for steps not saved yet. */
  versions: Readonly<Record<string, number>>;
  /** Text typed that can't be used, by field, kept as typed until it is put right. */
  unusable: Readonly<Record<string, string>>;
  /** The aim last chosen, by set id or by step id for all its sets, while no value says so. */
  aims: Readonly<Record<string, Aim>>;
}

export const EMPTY_DRAFT: RoutineDraft = {
  name: "",
  level: null,
  description: "",
  note: "",
  steps: [],
  versions: {},
  unusable: {},
  aims: {},
};

/** The draft an editor opens a saved routine with. */
export const draftOf = ({ name, level, description, note, steps }: Routine): RoutineDraft => ({
  ...EMPTY_DRAFT,
  name,
  level,
  description: description ?? "",
  note: note ?? "",
  steps,
});

type RoutineInput = Omit<Capabilities["modules.training.createRoutine"]["input"], "id">;

const blankIsNone = (text: string) => (text.trim() === "" ? null : text);

/** What saving `draft` sends. A step already saved sends no version, so it keeps its meaning. */
export function inputOf({ name, level, description, note, steps, versions }: RoutineDraft) {
  const sent = <Step extends { id: string; meaning: unknown }>({
    meaning: _meaning,
    ...step
  }: Step): Omit<Step, "meaning"> & { exerciseVersion?: number } => {
    const exerciseVersion = versions[step.id];
    return exerciseVersion === undefined ? step : { ...step, exerciseVersion };
  };
  return {
    name,
    level,
    description: blankIsNone(description),
    note: blankIsNone(note),
    steps: steps.map((step) => {
      if (step.kind === StepKind.Exercise) return sent(step);
      if (step.kind !== StepKind.Series) return step;
      return {
        ...step,
        steps: step.steps.map((member) =>
          member.kind === StepKind.Exercise ? sent(member) : member,
        ),
      };
    }),
  } satisfies RoutineInput;
}

/** Whether two drafts would save the same and show the same: opening a step changes neither. */
export const sameDraft = (a: RoutineDraft, b: RoutineDraft): boolean =>
  a === b || same([inputOf(a), a.unusable], [inputOf(b), b.unusable]);

/** Every exercise the draft's steps use, each once. */
export const exerciseIdsIn = (steps: readonly DraftStep[]): ReadonlySet<string> =>
  new Set(exercisesIn(steps).map(({ exerciseId }) => exerciseId));
