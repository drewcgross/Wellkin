import type { ToFinish } from "../../routine/routine-readiness.ts";
import type { TrainingText } from "../training-text.ts";

/** Says what finishes `item`: "Add an exercise". */
export const toFinishText = (item: ToFinish): TrainingText =>
  item.kind === "emptySeries"
    ? {
        key: "modules.training.routines.toFinish.emptySeries",
        values: { number: String(item.number) },
      }
    : { key: `modules.training.routines.toFinish.${item.kind}` };
