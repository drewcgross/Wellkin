import { StepKind } from "../../../routine/routine-document.ts";
import { stepNumber } from "../../../routine/routine-readiness.ts";
import { useEditor } from "./editor-context.ts";
import { ExerciseCard } from "./exercise-card.tsx";
import { SeriesCard } from "./series-card.tsx";
import { SupportingRow } from "./supporting-row.tsx";

/** The routine's steps in order, each edited where it stands. */
export function StepList() {
  const { draft } = useEditor();
  return (
    <ol className="flex flex-col gap-3">
      {draft.steps.map((step, index) => {
        const number = stepNumber(draft.steps, index);
        return step.kind === StepKind.Exercise ? (
          <ExerciseCard key={step.id} step={step} number={number} />
        ) : step.kind === StepKind.Series ? (
          <SeriesCard key={step.id} step={step} number={number} />
        ) : (
          <SupportingRow key={step.id} step={step} />
        );
      })}
    </ol>
  );
}
