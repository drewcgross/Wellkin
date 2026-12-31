import type { ToFinish } from "../../routine/routine-readiness.ts";
import type { TrainingText } from "../training-text.ts";
import { letterOf } from "./step-letters.ts";

/** Says what finishes `item`: "Add an exercise". */
export function toFinishText(item: ToFinish): TrainingText {
  if (item.kind === "emptySeries") {
    return {
      key: "modules.training.routines.toFinish.emptySeries",
      values: { number: String(item.number) },
    };
  }
  if (item.kind === "removedExercise") {
    const letter = item.member === null ? "" : letterOf(item.member);
    return {
      key: "modules.training.routines.toFinish.removedExercise",
      values: { step: `${item.number}${letter}` },
    };
  }
  return { key: `modules.training.routines.toFinish.${item.kind}` };
}
