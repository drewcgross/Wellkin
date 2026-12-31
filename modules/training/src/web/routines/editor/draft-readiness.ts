import { StepKind } from "../../../routine/routine-document.ts";
import { type ToFinish, toFinish } from "../../../routine/routine-readiness.ts";
import { type RoutineRule, stepViolations } from "../../../routine/routine-rules.ts";
import { ROUTINE_NAME } from "./field-anchor.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { partsOf } from "./unusable-text.ts";
import type { DraftStep } from "./draft-steps.ts";

// What is still to fix in a draft: what every routine needs to be ready, and the values that
// can't be saved. A target or a time not stated is never listed.

/** A value to put right before the routine can be saved. */
export interface ToFix {
  kind: "value";
  field: string;
  /** The step it is in: an exercise's name says where, where it has one. */
  step: DraftStep;
  /** Which value: a target field, `recovery`, `sets` or `time`. */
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

/** The values of `draft` that can't be saved, in the order of its steps. */
export function toFix(draft: RoutineDraft): ToFix[] {
  const fields = [...Object.keys(draft.unusable), ...brokenRules(draft).keys()];
  return draft.steps.flatMap((step) => {
    // The same value typed for every set is one thing to fix, at the first of them.
    const found = new Map<string, ToFix>();
    for (const field of fields) {
      const { id, part: named } = partsOf(field);
      const part = named.replace("targets.", "");
      if (holds(step, id) && !found.has(part))
        found.set(part, { kind: "value", field, step, part });
    }
    return [...found.values()];
  });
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
