import { StepKind } from "../../../routine/routine-document.ts";
import { isNumbered } from "../../../routine/routine-readiness.ts";
import { SeriesStep } from "../series-step.tsx";
import { SupportingStep } from "../supporting-step.tsx";
import type { DraftStep } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { ExerciseCard } from "./exercise-card.tsx";
import { StepMenu } from "./step-menu.tsx";

/**
 * The routine's steps in order. Those with no fields here yet read as on the routine's page, and
 * can still be moved, duplicated and removed.
 */
export function StepList() {
  const { draft, view } = useEditor();
  return (
    <ol className="@container flex flex-col gap-3">
      {draft.steps.map((step, index) => {
        const number = draft.steps.slice(0, index + 1).filter(isNumbered).length;
        return step.kind === StepKind.Exercise ? (
          <ExerciseCard key={step.id} step={step} number={number} />
        ) : step.kind === StepKind.Series ? (
          <SeriesStep
            key={step.id}
            step={step}
            number={number}
            view={view}
            heading="h3"
            actions={<Menu step={step} />}
          />
        ) : (
          <SupportingStep key={step.id} step={step} actions={<Menu step={step} />} />
        );
      })}
    </ol>
  );
}

/** Its menu, which stands for the step where focus goes to one. */
function Menu({ step }: { step: DraftStep }) {
  const { nameOf } = useEditor();
  return (
    <span
      data-step={step.id}
      role="group"
      aria-label={nameOf(step)}
      tabIndex={-1}
      className="-my-2.5 block shrink-0 scroll-mb-24 rounded-lg"
    >
      <StepMenu step={step} />
    </span>
  );
}
