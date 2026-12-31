import { type Recovery, StepKind } from "../../../routine/routine-document.ts";
import type { DraftStep } from "./draft-steps.ts";
import { changedRecovery } from "./set-operations.ts";

/** What was written, or null for spaces alone. */
export const blankIsNone = (text: string) => (text.trim() === "" ? null : text);

const stated = (recovery: Recovery | null): Recovery | null =>
  recovery && changedRecovery(recovery, { note: blankIsNone(recovery.note ?? "") });

/**
 * `steps` with only the recoveries the page shows, as they are sent and checked. A step keeps the
 * one between its sets while it has a single set, for when it has more again; until then nobody
 * can see it or put it right. One with neither a time nor a word in its note is none.
 */
export const withStatedRecoveries = (steps: readonly DraftStep[]): DraftStep[] =>
  steps.map((step) => {
    if (step.kind === StepKind.Series) return { ...step, recovery: stated(step.recovery) };
    if (step.kind !== StepKind.Exercise) return step;
    return {
      ...step,
      recovery: step.sets.length > 1 ? stated(step.recovery) : null,
      sets: step.sets.map((set) => ({ ...set, recovery: stated(set.recovery) })),
    };
  });
