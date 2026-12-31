import type { UnitSystem } from "@wellkin/core";
import { Button } from "@wellkin/core/web";
import { Info, MessageSquare } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { StepKind } from "../../routine/routine-document.ts";
import { stepNumber, toFinish, type ToFinish } from "../../routine/routine-readiness.ts";
import { hasOwnSets } from "../../routine/set-summary.ts";
import type { Available } from "../equipment-query.ts";
import { useTrainingText } from "../training-text.ts";
import { editRoutinePath } from "../paths.ts";
import { anchorOf } from "./field-anchor.ts";
import { toFinishText } from "./to-finish-text.ts";
import { ExerciseStep } from "./exercise-step.tsx";
import type { Routine } from "./routines-query.ts";
import { SeriesStep } from "./series-step.tsx";
import { LongText } from "./step-parts.tsx";
import { useStepView } from "./step-view.ts";
import { SupportingStep } from "./supporting-step.tsx";
import { useOneColumn } from "./use-narrow-page.ts";

/** A routine's note and its steps in order, with what its owner still has to finish. */
export function RoutineSteps({
  routine,
  unitSystem,
  available,
}: {
  routine: Routine;
  unitSystem: UnitSystem;
  available: Available | undefined;
}) {
  const say = useTrainingText();
  // A retired one is restored before it is edited.
  const isEditable = routine.origin === "private" && routine.retiredAt === null;
  const editPath = isEditable ? editRoutinePath(routine.id) : null;
  const view = useStepView(routine, unitSystem, available, editPath);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const own = routine.steps.flatMap((step) =>
    step.kind === StepKind.Exercise && hasOwnSets(step) ? [step.id] : [],
  );
  const allOpen = own.every((id) => open.has(id));
  const toggle = (id: string) => {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    setOpen(next);
  };
  return (
    <div className="min-w-0 xl:max-w-188 xl:flex-1">
      {routine.note !== null && <RoutineNote>{routine.note}</RoutineNote>}
      <section aria-labelledby="routine-steps">
        <div className="mb-1 flex min-h-11 items-center justify-between gap-2">
          <h3 id="routine-steps" className="text-xl">
            {say({ key: "modules.training.routines.steps" })}
          </h3>
          {own.length > 1 && (
            <Button variant="link" onClick={() => setOpen(new Set(allOpen ? [] : own))}>
              {say({
                key: allOpen
                  ? "modules.training.routines.hideAllSets"
                  : "modules.training.routines.viewAllSets",
              })}
            </Button>
          )}
        </div>
        {/* Only its owner can finish it. */}
        {editPath !== null && (
          <NotReady editPath={editPath} missing={toFinish(routine, view.isRemoved)} />
        )}
        {routine.steps.length > 0 && (
          <ol className="flex flex-col gap-2">
            {routine.steps.map((step, index) => {
              if (step.kind === StepKind.Exercise) {
                return (
                  <ExerciseStep
                    key={step.id}
                    step={step}
                    number={stepNumber(routine.steps, index)}
                    view={view}
                    open={open.has(step.id)}
                    onToggle={() => toggle(step.id)}
                  />
                );
              }
              if (step.kind === StepKind.Series) {
                return (
                  <SeriesStep
                    key={step.id}
                    step={step}
                    number={stepNumber(routine.steps, index)}
                    view={view}
                  />
                );
              }
              return <SupportingStep key={step.id} step={step} />;
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

/** The author's note on the whole routine, cut sooner where the page is one column. */
function RoutineNote({ children }: { children: string }) {
  const say = useTrainingText();
  const over = useOneColumn() ? 90 : 200;
  return (
    <div className="bg-accent-surface mb-6 flex gap-2 rounded-xl px-4 py-3 sm:mb-3">
      <span className="pt-0.5">
        <MessageSquare aria-hidden className="size-4.5" />
      </span>
      <div className="min-w-0">
        <h3 className="font-body text-text text-base font-semibold">
          {say({ key: "modules.training.routines.note" })}
        </h3>
        <div className="max-w-[65ch] break-words">
          <LongText over={over} to={over - 15} moreBelow>
            {children}
          </LongText>
        </div>
      </div>
    </div>
  );
}

/** What is left before the routine is ready to use, each leading to where the editor adds it. */
function NotReady({ editPath, missing }: { editPath: string; missing: readonly ToFinish[] }) {
  const say = useTrainingText();
  if (missing.length === 0) return null;
  return (
    <div className="pb-2">
      <p className="flex items-center gap-2">
        <Info aria-hidden className="size-5 shrink-0" />
        <span>
          <strong className="font-semibold">
            {say({ key: "modules.training.routines.notReadyYet" })}
          </strong>
          {" · "}
          {say({
            key: "modules.training.routines.toFinish",
            values: { count: missing.length },
          })}
        </span>
      </p>
      <ul className="flex flex-wrap gap-x-5 pl-7">
        {missing.map((item) => (
          <li key={anchorOf(item)}>
            <Link
              to={`${editPath}#${anchorOf(item)}`}
              className="text-primary hover:text-primary-hover inline-flex min-h-11 items-center rounded-md font-semibold no-underline underline-offset-3 hover:underline"
            >
              {say(toFinishText(item))}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
