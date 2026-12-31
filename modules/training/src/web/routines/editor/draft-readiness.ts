import {
  LONG_NOTE_MAX,
  NOTE_MAX,
  PRESCRIPTIONS_MAX,
  ROUTINE_DESCRIPTION_MAX,
  ROUTINE_NAME_MAX,
  StepKind,
  STEPS_MAX,
} from "../../../routine/routine-document.ts";
import { recoveryAfter } from "../../../routine/set-summary.ts";
import { type ToFinish, toFinish } from "../../../routine/routine-readiness.ts";
import { type RoutineRule, stepViolations } from "../../../routine/routine-rules.ts";
import { ROUTINE_NAME } from "./field-anchor.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { instructionField, noteField, partsOf, recoveryNoteField } from "./unusable-text.ts";
import type { DraftAny } from "./draft-steps.ts";
import { roundId } from "./series-rounds.ts";
import { everyStep } from "./step-places.ts";

// What is still to fix in a draft: what every routine needs to be ready, and the values that
// can't be saved. A target or a time not stated is never listed.

/** A value to put right before the routine can be saved. */
export interface ToFix {
  kind: "value";
  field: string;
  /** The step it is in, in a series or not, or null for the routine's own. */
  step: DraftAny | null;
  /** Which value: a target field, `time`, `recovery`, `sets`, `rounds`, `text`, `note`, `recovery.note`, the text's own name, or what there is too much of. */
  part: string;
}

export type LeftToDo = ToFinish | ToFix;

const holds = (step: DraftAny, id: string): boolean =>
  step.id === id || ("sets" in step && step.sets.some((set) => set.id === id));

/** The rules the values break, by field; typed text that can't be used is not among them. */
export function brokenRules({ steps }: Pick<RoutineDraft, "steps">): Map<string, RoutineRule> {
  const inSeries = new Set(
    steps.flatMap((step) => (step.kind === StepKind.Series ? step.steps.map(({ id }) => id) : [])),
  );
  return new Map(
    stepViolations(steps).map(({ field, rule }) => [asRoundField(field, inSeries), rule]),
  );
}

/** A series exercise's target as its field is named: one for every round is in the first's. */
function asRoundField(field: string, inSeries: ReadonlySet<string>): string {
  const { id, part } = partsOf(field);
  if (!inSeries.has(id)) return field;
  const [, index, target] = /^(?:rounds\.(\d+)|targets)\.(.+)$/u.exec(part) ?? [];
  return target === undefined ? field : `${roundId(id, Number(index ?? 0))}.targets.${target}`;
}

/** Whether `text` has more than `max` characters, as a save counts them. */
export const isTooLong = (text: string, max: number): boolean =>
  Array.from(text.normalize("NFC").trim()).length > max;

/** The note on each recovery of a step, by the set it follows or the series it is in. */
function recoveriesOf(step: DraftAny): { id: string; note: string | null }[] {
  if (step.kind === StepKind.Series) return [{ id: step.id, note: step.recovery?.note ?? null }];
  if (!("sets" in step)) return [];
  return step.sets.map(({ id }, index) => ({ id, note: recoveryAfter(step, index)?.note ?? null }));
}

/** The texts written in a step, not those in a series' steps, with how long each may be. */
function textsOf(step: DraftAny): { field: string; text: string | null; max: number }[] {
  if (step.kind === StepKind.Instruction) {
    return [{ field: instructionField(step.id), text: step.text, max: LONG_NOTE_MAX }];
  }
  const noted = "sets" in step ? [step, ...step.sets] : [step];
  return [
    ...noted.map(({ id, note }) => ({ field: noteField(id), text: note, max: NOTE_MAX })),
    ...recoveriesOf(step).map(({ id, note }) => ({
      field: recoveryNoteField(id),
      text: note,
      max: NOTE_MAX,
    })),
  ];
}

const tooLongTexts = (step: DraftAny): string[] =>
  textsOf(step)
    .filter(({ text, max }) => text !== null && isTooLong(text, max))
    .map(({ field }) => field);

/** The routine's own texts, with how long each may be. */
const TEXT_LIMITS = [
  ["name", ROUTINE_NAME_MAX],
  ["description", ROUTINE_DESCRIPTION_MAX],
  ["note", LONG_NOTE_MAX],
] as const;

/** What a routine holds too much of to be saved, and the most it may. */
export const HELD_MAX = { tooManySteps: STEPS_MAX, tooManySets: PRESCRIPTIONS_MAX } as const;

/** Too much for one routine, put right from its last step. */
function tooMuchIn(draft: RoutineDraft, broken: ReadonlyMap<string, RoutineRule>): ToFix[] {
  const last = draft.steps.at(-1);
  const isOver = { tooManySteps: draft.steps.length > STEPS_MAX, tooManySets: broken.has("steps") };
  const part = (["tooManySteps", "tooManySets"] as const).find((each) => isOver[each]);
  return last && part ? [{ kind: "value", field: last.id, step: null, part }] : [];
}

/** The values of `draft` that can't be saved, in the order they stand on the page. */
export function toFix(draft: RoutineDraft): ToFix[] {
  const broken = brokenRules(draft);
  const fields = [...Object.keys(draft.unusable), ...broken.keys()];
  const texts = TEXT_LIMITS.filter(([text, max]) => isTooLong(draft[text], max)).map(
    ([text]): ToFix => ({ kind: "value", field: text, step: null, part: text }),
  );
  const inSteps = everyStep(draft.steps).flatMap((step) => {
    // The same value typed for every set is one thing to fix, at the first of them.
    const found = new Map<string, ToFix>();
    for (const field of [...fields, ...tooLongTexts(step)]) {
      const { id, part: named } = partsOf(field);
      const part = named.replace(/^(?:rounds\.\d+\.)?targets\./u, "");
      if (holds(step, id) && !found.has(part))
        found.set(part, { kind: "value", field, step, part });
    }
    return [...found.values()];
  });
  return [...texts, ...tooMuchIn(draft, broken), ...inSteps];
}

/** Everything left to do before `draft` is ready to use, the name first. */
export function leftToDo(
  draft: RoutineDraft,
  isRemoved: (exerciseId: string) => boolean,
): LeftToDo[] {
  const missing = toFinish(draft, isRemoved);
  const name = missing.filter(({ kind }) => kind === "name");
  return [...name, ...toFix(draft), ...missing.filter(({ kind }) => kind !== "name")];
}

/** The first field that stops `draft` being saved, or null when it can be. */
export const blockedBy = (draft: RoutineDraft): string | null =>
  draft.name.trim() === "" ? ROUTINE_NAME : (toFix(draft)[0]?.field ?? null);
