import {
  PRESCRIPTIONS_MAX,
  ROUNDS_MAX,
  SERIES_STEPS_MAX,
  SETS_MAX,
  StepKind,
  STEPS_MAX,
  TargetsPer,
} from "../../../routine/routine-document.ts";
import { prescriptionsIn } from "../../../routine/routine-rules.ts";
import type { DraftAny, DraftExercise, DraftSeries } from "./draft-steps.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { findStep, seriesHolding } from "./step-places.ts";

// How much more a routine can hold, so that the editor never offers what would be too much to
// save. A series' round counts as a set only where its targets are its own.

/** What there can be too much of in a routine. */
export type Held = "steps" | "sets";

/** The most of each a routine may hold. */
export const HELD_MAX = { steps: STEPS_MAX, sets: PRESCRIPTIONS_MAX } as const;

type Steps = Pick<RoutineDraft, "steps">;

const setsHeld = ({ steps }: Steps): number =>
  steps.reduce((held, step) => held + prescriptionsIn(step), 0);

/** What `draft` holds more of than can be saved. */
export const tooMuchIn = (draft: Steps): Held[] => [
  ...(draft.steps.length > STEPS_MAX ? ["steps" as const] : []),
  ...(setsHeld(draft) > PRESCRIPTIONS_MAX ? ["sets" as const] : []),
];

/** How many more steps and sets `draft` can take; none when it has too many already. */
export const roomIn = (draft: Steps): Record<Held, number> => ({
  steps: Math.max(STEPS_MAX - draft.steps.length, 0),
  sets: Math.max(PRESCRIPTIONS_MAX - setsHeld(draft), 0),
});

/** What keeps another exercise out of `draft`, or null when there is room for one. */
export function fullOf(draft: Steps, { inSeries }: { inSeries: boolean }): Held | null {
  const room = roomIn(draft);
  if (!inSeries && room.steps === 0) return "steps";
  return room.sets === 0 ? "sets" : null;
}

export const hasRoom = ({ steps }: DraftSeries): boolean => steps.length < SERIES_STEPS_MAX;

/** Whether there is room for `more` sets, and for one more step beside the step `id`. */
function fitsBeside(draft: Steps, id: string, more: number): boolean {
  const room = roomIn(draft);
  const series = seriesHolding(draft, id);
  return more <= room.sets && (series === undefined ? room.steps > 0 : hasRoom(series));
}

/** Whether an exercise can be added after the step `id`. */
export const canAddAfter = (draft: Steps, id: string): boolean => fitsBeside(draft, id, 1);

export const canDuplicate = (draft: Steps, step: DraftAny): boolean =>
  fitsBeside(draft, step.id, prescriptionsIn(findStep(draft, step.id) ?? step));

/** Whether `step` can have one more set. */
export const canAddSet = (draft: Steps, { sets }: DraftExercise): boolean =>
  sets.length < SETS_MAX && roomIn(draft).sets > 0;

/** The most sets `step` can have, all alike. */
export const mostSets = (draft: Steps, { sets }: DraftExercise): number =>
  Math.min(SETS_MAX, sets.length + roomIn(draft).sets);

/** The most rounds `series` can have: each adds a set for every exercise that varies by round. */
export function mostRounds(draft: Steps, { rounds, steps }: DraftSeries): number {
  const varied = steps.filter(
    (step) => step.kind === StepKind.Exercise && step.prescription.per === TargetsPer.ByRound,
  ).length;
  if (varied === 0) return ROUNDS_MAX;
  return Math.min(ROUNDS_MAX, rounds + Math.floor(roomIn(draft).sets / varied));
}

/** Whether the step `id` can leave its series, where an exercise has a set for each round. */
export function canMoveOut(draft: Steps, id: string): boolean {
  const series = seriesHolding(draft, id);
  const member = findStep(draft, id);
  if (series === undefined || member === undefined) return false;
  const sets = member.kind === StepKind.Exercise ? Math.min(series.rounds, SETS_MAX) : 0;
  const room = roomIn(draft);
  return room.steps > 0 && sets - prescriptionsIn(member) <= room.sets;
}

/** Whether each round of the exercise `id` of a series can have targets of its own. */
export function canVaryRounds(draft: Steps, id: string): boolean {
  const rounds = seriesHolding(draft, id)?.rounds ?? 1;
  const member = findStep(draft, id);
  return member !== undefined && rounds - prescriptionsIn(member) <= roomIn(draft).sets;
}

/** Whether `after`, a change to `before`, still fits, or at least holds no more sets than it did. */
export const fitsAfter = (before: Steps, after: Steps): boolean =>
  setsHeld(after) <= Math.max(PRESCRIPTIONS_MAX, setsHeld(before));
