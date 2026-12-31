import type { ExerciseStep } from "../../routine/routine-document.ts";
import type { SetRun } from "../../routine/set-summary.ts";
import type { Targets } from "../../routine/targets.ts";
import { useTrainingText } from "../training-text.ts";
import { type TargetContext, targetsText } from "./target-text.ts";

/** One effort over a time or a distance, as a run is, reads without "1 ×". */
const isOneEffort = (targets: Targets) =>
  targets.distance !== undefined || targets.duration !== undefined;

/** Reads a run of `step`'s sets on a line ("3 × 8 reps · 60 kg"), or how many when untargeted. */
export function useRunText(
  { sets }: Pick<ExerciseStep, "sets">,
  context: TargetContext,
): (run: SetRun) => string {
  const say = useTrainingText();
  return ({ count, targets }) => {
    const text = targetsText(targets, context);
    if (text === "") {
      return say({ key: "modules.training.routines.sets.total", values: { count } });
    }
    return sets.length === 1 && isOneEffort(targets)
      ? text
      : say({
          key: "modules.training.routines.sets.run",
          values: { count: String(count), targets: text },
        });
  };
}
