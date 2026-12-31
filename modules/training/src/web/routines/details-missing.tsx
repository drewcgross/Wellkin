import { Info } from "lucide-react";
import type { ToFinish } from "../../routine/routine-readiness.ts";
import { useTrainingText } from "../training-text.ts";
import { NOT_READY, useRoutineScope } from "./routine-scope.tsx";

/**
 * Says a routine isn't ready to use, as its owner has details to fill in. The steps say which; a
 * routine with no exercise has no step to say so, so it is said here. An administrator reads it as
 * the list marks it, as users don't find the routine.
 */
export function DetailsMissing({ missing }: { missing: readonly ToFinish[] }) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  return (
    <p className="flex items-center gap-2">
      <Info aria-hidden className="text-info size-4.5 shrink-0" />
      <span>
        <strong className="font-semibold">
          {say(system ? NOT_READY : { key: "modules.training.routines.detailsMissing" })}
        </strong>
        {missing.some(({ kind }) => kind === "exercise") && (
          <>
            {" · "}
            {say({ key: "modules.training.routines.needsExercise" })}
          </>
        )}
      </span>
    </p>
  );
}
