import {
  LONG_NOTE_MAX,
  NOTE_MAX,
  ROUTINE_DESCRIPTION_MAX,
  ROUTINE_NAME_MAX,
  StepKind,
} from "../../../routine/routine-document.ts";
import { type ToFinish, toFinish } from "../../../routine/routine-readiness.ts";
import { type RoutineRule, stepViolations } from "../../../routine/routine-rules.ts";
import { ROUTINE_NAME } from "./field-anchor.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { instructionField, noteField, partsOf } from "./unusable-text.ts";
import type { DraftStep } from "./draft-steps.ts";

// What is still to fix in a draft: what every routine needs to be ready, and the values that
// can't be saved. A target or a time not stated is never listed.

/** A value to put right before the routine can be saved. */
export interface ToFix {
  kind: "value";
  field: string;
  /** The step it is in, or null for one of the routine's own texts. */
  step: DraftStep | null;
  /** Which value: a target field, `time`, `recovery`, `sets`, `text`, `note`, or the text's own name. */
  part: string;
}

export type LeftToDo = ToFinish | ToFix;

const holds = (step: DraftStep, id: string): boolean =>
  step.id === id ||
  (step.kind === StepKind.Exercise && step.sets.some((set) => set.id === id)) ||
  (step.kind === StepKind.Series && step.steps.some((member) => member.id === id));

/** The rules the values break, by field; typed text that can't be used is not among them. */
export const brokenRules = ({ steps }: Pick<RoutineDraft, "steps">): Map<string, RoutineRule> =>
  new Map(stepViolations(steps).map(({ field, rule }) => [field, rule]));

/** Whether `text` has more than `max` characters, as a save counts them. */
export const isTooLong = (text: string, max: number): boolean =>
  Array.from(text.normalize("NFC").trim()).length > max;

/** The texts written in a step, each with its field and how long it may be. */
function textsOf(step: DraftStep): { field: string; text: string | null; max: number }[] {
  if (step.kind === StepKind.Instruction) {
    return [{ field: instructionField(step.id), text: step.text, max: LONG_NOTE_MAX }];
  }
  const noted =
    step.kind === StepKind.Exercise
      ? [step, ...step.sets]
      : step.kind === StepKind.Series
        ? step.steps.flatMap((member) => (member.kind === StepKind.Exercise ? [member] : []))
        : [step];
  return noted.map(({ id, note }) => ({ field: noteField(id), text: note, max: NOTE_MAX }));
}

const tooLongTexts = (step: DraftStep): string[] =>
  textsOf(step)
    .filter(({ text, max }) => text !== null && isTooLong(text, max))
    .map(({ field }) => field);

/** The routine's own texts, with how long each may be. */
const TEXT_LIMITS = [
  ["name", ROUTINE_NAME_MAX],
  ["description", ROUTINE_DESCRIPTION_MAX],
  ["note", LONG_NOTE_MAX],
] as const;

/** The values of `draft` that can't be saved, in the order they stand on the page. */
export function toFix(draft: RoutineDraft): ToFix[] {
  const fields = [...Object.keys(draft.unusable), ...brokenRules(draft).keys()];
  const texts = TEXT_LIMITS.filter(([text, max]) => isTooLong(draft[text], max)).map(
    ([text]): ToFix => ({ kind: "value", field: text, step: null, part: text }),
  );
  const inSteps = draft.steps.flatMap((step) => {
    // The same value typed for every set is one thing to fix, at the first of them.
    const found = new Map<string, ToFix>();
    for (const field of [...fields, ...tooLongTexts(step)]) {
      const { id, part: named } = partsOf(field);
      const part = named.replace("targets.", "");
      if (holds(step, id) && !found.has(part))
        found.set(part, { kind: "value", field, step, part });
    }
    return [...found.values()];
  });
  return [...texts, ...inSteps];
}

/** Everything left to do before `draft` is ready to use, the name first. */
export function leftToDo(draft: RoutineDraft): LeftToDo[] {
  const missing = toFinish(draft);
  const name = missing.filter(({ kind }) => kind === "name");
  return [...name, ...toFix(draft), ...missing.filter(({ kind }) => kind !== "name")];
}

/** The first field that stops `draft` being saved, or null when it can be. */
export const blockedBy = (draft: RoutineDraft): string | null =>
  draft.name.trim() === "" ? ROUTINE_NAME : (toFix(draft)[0]?.field ?? null);
