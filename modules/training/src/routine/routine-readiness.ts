import { type InstructionStep, type SeriesStep, StepKind } from "./routine-document.ts";

// Ready to use (R-10), worked out from the routine and never stored: the one definition for the
// server's lists, the routine's page and the editor. Values that break a rule never get this far:
// a save refuses them (`routine-rules.ts`). A target or a time not stated is never listed.

/** A thing still to finish before a routine is ready to use. */
export type ToFinish =
  | { kind: "name" }
  /** No exercise anywhere, and no empty series to add one to. */
  | { kind: "exercise" }
  | { kind: "emptySeries"; stepId: string; number: number }
  | { kind: "emptyInstruction"; stepId: string }
  /** `member`: its place among its series' exercises, from 0; null outside a series. */
  | { kind: "removedExercise"; stepId: string; number: number; member: number | null };

/** As much of a step as readiness needs, so a draft can be asked too. */
type ReadinessStep =
  | { kind: Exclude<StepKind, "instruction" | "series">; id: string; exerciseId?: string }
  | Pick<InstructionStep, "kind" | "id" | "text">
  | (Pick<SeriesStep, "kind" | "id"> & { steps: readonly ReadinessStep[] });

/** Steps that carry a number: exercises and series. Breaks and instructions have none. */
export const isNumbered = (step: { kind: StepKind }): boolean =>
  step.kind === StepKind.Exercise || step.kind === StepKind.Series;

/** The number the step at `index` carries, or that the numbered one before it does. */
export const stepNumber = (steps: readonly { kind: StepKind }[], index: number): number =>
  steps.slice(0, index + 1).filter(isNumbered).length;

/**
 * What `routine` still needs, in the order it appears on the page; empty when it is ready.
 * `isRemoved` says which exercises are no longer in the app, so can't be done.
 */
export function toFinish(
  routine: { name: string; steps: readonly ReadinessStep[] },
  isRemoved: (exerciseId: string) => boolean,
): ToFinish[] {
  const missing: ToFinish[] = routine.name.trim() === "" ? [{ kind: "name" }] : [];
  let number = 0;
  let hasExercise = false;
  let hasEmptySeries = false;
  const check = (step: ReadinessStep, member: number | null) => {
    if (step.kind === StepKind.Exercise) {
      hasExercise = true;
      if (step.exerciseId !== undefined && isRemoved(step.exerciseId)) {
        missing.push({ kind: "removedExercise", stepId: step.id, number, member });
      }
    }
    if (step.kind === StepKind.Instruction && !step.text?.trim()) {
      missing.push({ kind: "emptyInstruction", stepId: step.id });
    }
  };
  for (const step of routine.steps) {
    if (isNumbered(step)) number += 1;
    check(step, null);
    if (step.kind !== StepKind.Series) continue;
    // A series of rests and instructions alone repeats no activity, so it needs one too.
    if (!step.steps.some(({ kind }) => kind === StepKind.Exercise)) {
      hasEmptySeries = true;
      missing.push({ kind: "emptySeries", stepId: step.id, number });
    }
    let members = 0;
    for (const member of step.steps) {
      check(member, members);
      if (member.kind === StepKind.Exercise) members += 1;
    }
  }
  if (!hasExercise && !hasEmptySeries) missing.push({ kind: "exercise" });
  return missing;
}

/** Whether `routine` is ready to use. */
export const isReady = (...asked: Parameters<typeof toFinish>): boolean =>
  toFinish(...asked).length === 0;
