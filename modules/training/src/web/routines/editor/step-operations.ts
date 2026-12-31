import {
  type AdoptedMeaning,
  RecoveryPer,
  SetKind,
  StepKind,
} from "../../../routine/routine-document.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import type {
  DraftExercise,
  DraftMember,
  DraftSeries,
  DraftSet,
  DraftStep,
  DraftSupporting,
} from "./draft-steps.ts";
import { inStep } from "./editor-state.ts";
import { fullOf, type Held, roomIn } from "./routine-room.ts";
import { setsAsRounds } from "./series-rounds.ts";
import { duplicateSet } from "./set-operations.ts";
import { besideStep, changeBeside, replaceStep, seriesHolding, seriesIn } from "./step-places.ts";
import { withCopied } from "./unusable-text.ts";

// What the editor does to a routine's steps, of whatever kind. Each takes a draft and gives back
// a new one; an id that isn't there changes nothing.

/** An exercise as the editor last read it: what a new step for it adopts, and which version. */
export interface AdoptedExercise extends AdoptedMeaning {
  id: string;
  version: number;
}

/**
 * Where an exercise is added: at the end, straight after a step, at the end of a series, or
 * in place of a step's own.
 */
export type Destination =
  | { kind: "end" }
  | { kind: "after"; stepId: string }
  | { kind: "series"; seriesId: string }
  | { kind: "replace"; stepId: string };

export const END: Destination = { kind: "end" };

const NEW_SETS = 3;

/** What `exercise` means now, for a step to adopt. */
export const meaningOf = ({
  performanceFields,
  laterality,
  loadBasis,
  distanceScale,
}: AdoptedExercise): AdoptedMeaning => ({
  performanceFields,
  laterality,
  loadBasis,
  distanceScale,
});

const isStrength = ({ performanceFields }: AdoptedExercise) =>
  !performanceFields.includes("duration") && !performanceFields.includes("distance");

/** Adds a step for `exercise` at `to`: three sets with no targets, or one effort for cardio. */
export function addExercise(
  draft: RoutineDraft,
  exercise: AdoptedExercise,
  to: Destination,
  nextId: () => string,
): { draft: RoutineDraft; id: string } {
  // With little room left it has as many sets as there is room for.
  const count = isStrength(exercise) ? Math.min(NEW_SETS, Math.max(roomIn(draft).sets, 1)) : 1;
  const step: DraftExercise = {
    id: nextId(),
    kind: StepKind.Exercise,
    exerciseId: exercise.id,
    meaning: meaningOf(exercise),
    sets: Array.from({ length: count }, () => ({
      id: nextId(),
      kind: SetKind.Working,
      targets: {},
      recovery: null,
      note: null,
    })),
    recoveryPer: RecoveryPer.Step,
    recovery: null,
    note: null,
  };
  return {
    id: step.id,
    draft: {
      ...insertExercise(draft, step, to),
      versions: { ...draft.versions, [step.id]: exercise.version },
    },
  };
}

function insertExercise(draft: RoutineDraft, step: DraftExercise, to: Destination): RoutineDraft {
  const series = seriesAt(draft, to);
  if (series !== undefined) {
    const after = to.kind === "after" ? series.steps.findIndex(({ id }) => id === to.stepId) : -1;
    const at = after < 0 ? series.steps.length : after + 1;
    // A new exercise has nothing filled in, so every round is the same.
    const steps = series.steps.toSpliced(at, 0, setsAsRounds(step));
    return replaceStep(draft, series.id, { ...series, steps });
  }
  const at = to.kind === "after" ? draft.steps.findIndex(({ id }) => id === to.stepId) : -1;
  return {
    ...draft,
    steps: at < 0 ? [...draft.steps, step] : draft.steps.toSpliced(at + 1, 0, step),
  };
}

/** The series an exercise added at `to` goes into, if any. */
export const seriesAt = (draft: RoutineDraft, to: Destination): DraftSeries | undefined =>
  to.kind === "series"
    ? seriesIn(draft).find(({ id }) => id === to.seriesId)
    : to.kind === "after"
      ? seriesHolding(draft, to.stepId)
      : undefined;

/** What keeps an exercise from being added at `to`, or null; one put in place of another adds nothing. */
export const fullAt = (draft: RoutineDraft, to: Destination): Held | null =>
  to.kind === "replace" ? null : fullOf(draft, { inSeries: seriesAt(draft, to) !== undefined });

/** Adds an empty warm-up, cooldown, rest or instruction at the end. */
export function addSupporting(
  draft: RoutineDraft,
  kind: DraftSupporting["kind"],
  nextId: () => string,
): { draft: RoutineDraft; id: string } {
  const id = nextId();
  const step: DraftSupporting =
    kind === StepKind.Instruction ? { id, kind, text: null } : { id, kind, time: null, note: null };
  return { id, draft: { ...draft, steps: [...draft.steps, step] } };
}

/** Whether the step `id` can move `by` one place, within its series if it is in one. */
export function canMoveStep(draft: RoutineDraft, id: string, by: -1 | 1): boolean {
  const steps = besideStep(draft, id);
  const at = steps.findIndex((step) => step.id === id);
  return at >= 0 && steps[at + by] !== undefined;
}

/** Moves the step `id` up (-1) or down (1) one place, never out of its series. */
export function moveStep(draft: RoutineDraft, id: string, by: -1 | 1): RoutineDraft {
  if (!canMoveStep(draft, id, by)) return draft;
  return changeBeside(draft, id, (steps) => {
    const at = steps.findIndex((step) => step.id === id);
    return steps.toSpliced(at, 1).toSpliced(at + by, 0, ...steps.slice(at, at + 1));
  });
}

export const removeStep = (draft: RoutineDraft, id: string): RoutineDraft =>
  changeBeside(draft, id, (steps) => steps.filter((step) => step.id !== id));

/**
 * Puts a copy of the step `id` after it, with its targets, the text that can't be used among
 * them, and what its exercises meant when it adopted them, so a copy of one that changed since
 * waits for review as it does.
 */
export function duplicateStep(
  draft: RoutineDraft,
  id: string,
  nextId: () => string,
): { draft: RoutineDraft; id: string } | null {
  const versions: Record<string, number> = {};
  const copies: Record<string, string> = {};
  const names: [string, string][] = [];
  const idOfCopy = (sourceId: string) => {
    const copyId = nextId();
    const version = draft.versions[sourceId];
    if (version !== undefined) versions[copyId] = version;
    copies[copyId] = sourceId;
    names.push([sourceId, copyId]);
    return copyId;
  };
  const copySet = (set: DraftSet): DraftSet => {
    const copyId = nextId();
    names.push([set.id, copyId]);
    return { ...set, id: copyId };
  };
  const copyMember = (member: DraftMember): DraftMember => ({ ...member, id: idOfCopy(member.id) });
  const copyStep = (step: DraftStep): DraftStep => {
    const copyId = idOfCopy(step.id);
    if (step.kind === StepKind.Series) {
      return { ...step, id: copyId, steps: step.steps.map(copyMember) };
    }
    if (step.kind !== StepKind.Exercise) return { ...step, id: copyId };
    return { ...step, id: copyId, sets: step.sets.map(copySet) };
  };
  const inserted = copyAfter(draft, id, { copyStep, copyMember });
  if (inserted === null) return null;
  return {
    id: inserted.id,
    draft: withCopied(
      {
        ...inserted.draft,
        versions: { ...draft.versions, ...versions },
        copies: { ...draft.copies, ...copies },
      },
      names,
    ),
  };
}

/** Copies the set `id` of the step `stepId`, with what was typed and chosen for it, to follow it. */
export const duplicateSetOf =
  (stepId: string, id: string, nextId: () => string) =>
  (draft: RoutineDraft): RoutineDraft => {
    const copyId = nextId();
    const inserted = inStep(stepId, (step) => duplicateSet(step, id, () => copyId))(draft);
    return withCopied(inserted, [[id, copyId]]);
  };

/** Puts a copy of the step `id` after it, made as a step or as one in a series. */
function copyAfter(
  draft: RoutineDraft,
  id: string,
  {
    copyStep,
    copyMember,
  }: { copyStep: (step: DraftStep) => DraftStep; copyMember: (step: DraftMember) => DraftMember },
): { draft: RoutineDraft; id: string } | null {
  const series = seriesHolding(draft, id);
  if (series !== undefined) {
    const at = series.steps.findIndex((member) => member.id === id);
    const copies = series.steps.slice(at, at + 1).map(copyMember);
    const steps = series.steps.toSpliced(at + 1, 0, ...copies);
    return { id: copies[0]?.id ?? id, draft: replaceStep(draft, series.id, { ...series, steps }) };
  }
  const step = draft.steps.find((each) => each.id === id);
  if (step === undefined) return null;
  const copy = copyStep(step);
  return { id: copy.id, draft: replaceStep(draft, id, step, copy) };
}
