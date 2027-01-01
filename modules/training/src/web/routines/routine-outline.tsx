import type { UnitSystem } from "@wellkin/core";
import { type ReactNode, useId, useState } from "react";
import {
  type ExerciseStep,
  type SeriesMember,
  type SeriesStep,
  StepKind,
} from "../../routine/routine-document.ts";
import { isNumbered, stepNumber } from "../../routine/routine-readiness.ts";
import { seriesShapeOf } from "../../routine/series-shape.ts";
import { hasOwnSets } from "../../routine/set-summary.ts";
import { Laterality } from "../../vocabulary/exercise-terms.ts";
import { useTrainingText } from "../training-text.ts";
import { useBreakText } from "./break-text.ts";
import { SetCounts, SetsSummary, SetsToggle } from "./exercise-step.tsx";
import { LibraryNotices } from "./library-notice.tsx";
import { RoutineNote } from "./routine-steps.tsx";
import type { Routine } from "./routines-query.ts";
import { MemberTargets } from "./series-step.tsx";
import { SetTable } from "./set-table.tsx";
import { numbered } from "./step-letters.ts";
import { NotStated, SPACE, StepNote, WholeWords } from "./step-parts.tsx";
import { type StepView, useStepView } from "./step-view.ts";
import { type SupportingStepData, SupportingValue } from "./supporting-step.tsx";

/**
 * A routine's note and steps as its page words them, in one narrow column: for a look at a routine beside
 * something else. Nothing in it is a link, so looking never leads away.
 */
export function RoutineOutline({
  routine,
  unitSystem,
}: {
  routine: Pick<Routine, "note" | "steps" | "exercises">;
  unitSystem: UnitSystem;
}) {
  const view = useStepView(routine, unitSystem, undefined);
  return (
    <div className="@container">
      {routine.note !== null && <RoutineNote>{routine.note}</RoutineNote>}
      <ol>
        {routine.steps.map((step, index) => (
          <Item
            key={step.id}
            number={isNumbered(step) ? String(stepNumber(routine.steps, index)) : null}
            className="border-border border-t py-2"
            numberClassName="w-4"
          >
            {step.kind === StepKind.Exercise ? (
              <Exercise step={step} view={view} />
            ) : step.kind === StepKind.Series ? (
              <Series step={step} number={stepNumber(routine.steps, index)} view={view} />
            ) : (
              <Supporting step={step} />
            )}
          </Item>
        ))}
      </ol>
    </div>
  );
}

function Item({
  number,
  className,
  numberClassName,
  children,
}: {
  number: string | null;
  className: string;
  numberClassName: string;
  children: ReactNode;
}) {
  return (
    <li className={`flex gap-2 ${className}`}>
      <span className={`text-text-muted shrink-0 font-semibold ${numberClassName}`}>{number}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">{children}</div>
    </li>
  );
}

const TITLE = "font-semibold";
const FACT = "text-text-muted text-sm";

function Name({ id, exerciseId, view }: { id: string; exerciseId: string; view: StepView }) {
  const say = useTrainingText();
  return (
    <span id={id} className={TITLE}>
      <WholeWords>
        {view.exerciseOf(exerciseId)?.name ??
          say({ key: "modules.training.routines.exercise.removed" })}
      </WholeWords>
    </span>
  );
}

const useEachSide = () => {
  const say = useTrainingText();
  return ({ meaning }: Pick<ExerciseStep, "meaning">) =>
    meaning.laterality === Laterality.Unilateral
      ? say({ key: "modules.training.routines.exercise.eachSide" })
      : undefined;
};

function Exercise({ step, view }: { step: ExerciseStep; view: StepView }) {
  const sides = useEachSide()(step);
  const nameId = useId();
  const [isOpen, setOpen] = useState(false);
  const context = view.contextOf(step, false);
  const isOwn = hasOwnSets(step);
  return (
    <>
      <div className="flex justify-between gap-2">
        <div className="min-w-0">
          <Name id={nameId} exerciseId={step.exerciseId} view={view} />
        </div>
        {isOwn && <SetsToggle nameId={nameId} open={isOpen} onToggle={() => setOpen(!isOpen)} />}
      </div>
      <LibraryNotices step={step} nameId={nameId} view={view} />
      {isOwn && <SetCounts step={step} />}
      {!isOpen ? (
        <SetsSummary step={step} context={context} before={sides} />
      ) : (
        sides !== undefined && <span className={FACT}>{sides}</span>
      )}
      <StepNote note={step.note} tone="muted" />
      {isOpen && (
        // Under the number too: its columns need the width.
        <div className="-ml-6">
          <SetTable step={step} context={context} isInColumn />
        </div>
      )}
    </>
  );
}

function Series({ step, number, view }: { step: SeriesStep; number: number; view: StepView }) {
  const say = useTrainingText();
  const breakText = useBreakText();
  const shape = seriesShapeOf(
    step.steps,
    (exerciseId) => view.exerciseOf(exerciseId)?.activityKind ?? null,
  );
  const recovery = breakText(step.recovery?.time ?? null);
  return (
    <>
      <span className={TITLE}>
        {say({
          key: "modules.training.routines.series.named",
          values: {
            series: say({ key: `modules.training.routines.series.${shape}` }),
            rounds: say({
              key: "modules.training.routines.series.roundCount",
              values: { count: step.rounds },
            }),
          },
        })}
      </span>
      {step.steps.length > 1 && (
        <span className={FACT}>
          {say({ key: `modules.training.routines.series.${shape}.hint` })}
        </span>
      )}
      {step.recovery !== null && (
        <span className={FACT}>
          {recovery === "" ? (
            <>
              {say({ key: "modules.training.routines.series.recovery" })}
              {SPACE}
              <NotStated />
            </>
          ) : (
            say({
              key: "modules.training.routines.series.recoveryOf",
              values: { time: recovery },
            })
          )}
        </span>
      )}
      <StepNote note={step.recovery?.note ?? null} tone="muted" />
      <StepNote note={step.note} tone="muted" />
      {step.steps.length === 0 ? (
        <span>{say({ key: "modules.training.routines.series.empty" })}</span>
      ) : (
        <ol className="pt-1">
          {numbered(step.steps, number).map(({ member, label }) => (
            <Item
              key={member.id}
              number={member.kind === StepKind.Exercise ? label : null}
              className="border-border py-1.5 not-first:border-t"
              numberClassName="w-5.5"
            >
              <Member step={member} view={view} />
            </Item>
          ))}
        </ol>
      )}
    </>
  );
}

function Member({ step, view }: { step: SeriesMember; view: StepView }) {
  const eachSide = useEachSide();
  const nameId = useId();
  if (step.kind !== StepKind.Exercise) return <Supporting step={step} />;
  const sides = eachSide(step);
  return (
    <>
      <Name id={nameId} exerciseId={step.exerciseId} view={view} />
      <LibraryNotices step={step} nameId={nameId} view={view} />
      <div className="tabular-nums">
        <MemberTargets step={step} view={view} tone="muted" />
      </div>
      {sides !== undefined && <span className={FACT}>{sides}</span>}
      <StepNote note={step.note} tone="muted" />
    </>
  );
}

function Supporting({ step }: { step: SupportingStepData }) {
  const say = useTrainingText();
  return (
    <>
      <span className={TITLE}>{say({ key: `modules.training.routines.step.${step.kind}` })}</span>
      <div className="tabular-nums">
        <SupportingValue step={step} />
      </div>
      {step.kind !== StepKind.Instruction && <StepNote note={step.note} tone="muted" />}
    </>
  );
}
