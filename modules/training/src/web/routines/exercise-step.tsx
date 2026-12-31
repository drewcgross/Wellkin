import { MessageSquare } from "lucide-react";
import { useId } from "react";
import { type ExerciseStep as Step, SetKind } from "../../routine/routine-document.ts";
import { hasOwnSets, recoveryBetweenSets, setsOf, workingRuns } from "../../routine/set-summary.ts";
import type { Targets } from "../../routine/targets.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { useBreakText } from "./break-text.ts";
import { SetTable } from "./set-table.tsx";
import { EachSide, EstimateLine, ExerciseName, NotListed, StepNote } from "./step-parts.tsx";
import type { StepView } from "./step-view.ts";
import { type TargetContext, targetsText, unbroken } from "./target-text.ts";

/**
 * An exercise: its working sets summed up on a line for each run of the same targets, or, where
 * its sets are its own, every one of them in a table behind View sets.
 */
export function ExerciseStep({
  step,
  number,
  view,
  open,
  onToggle,
}: {
  step: Step;
  number: number;
  view: StepView;
  /** Whether its table of sets shows. */
  open: boolean;
  onToggle: () => void;
}) {
  const say = useTrainingText();
  const id = useId();
  const own = hasOwnSets(step);
  const context = view.contextOf(step, false);
  return (
    <li>
      <section
        aria-labelledby={`${id}-number ${id}-name`}
        className="card p-4 sm:px-5 sm:py-4 @max-[260px]:px-2.5"
      >
        <div className="flex flex-wrap gap-x-2">
          <span id={`${id}-number`} className="text-text-muted w-6 shrink-0 pt-0.5 font-semibold">
            {number}
          </span>
          <div className="flex min-w-0 flex-1 basis-24 flex-col">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h4
                id={`${id}-name`}
                className="text-text-strong min-w-0 text-lg leading-[1.35] break-words"
              >
                <ExerciseName exercise={view.exerciseOf(step.exerciseId)} />
              </h4>
              <EachSide meaning={step.meaning} tone="muted" />
            </div>
            <NotListed needs={view.notListedOf(step.exerciseId)} />
            {own && (
              <span className="text-text-muted text-sm">
                {([SetKind.WarmUp, SetKind.Working] as const)
                  .flatMap((kind) => {
                    const count = setsOf(step, kind).length;
                    return count === 0 ? [] : unbroken(say(COUNT[kind](count)));
                  })
                  .join(" · ")}
              </span>
            )}
          </div>
          {own && (
            <button
              type="button"
              aria-expanded={open}
              aria-describedby={`${id}-name`}
              className="text-primary hover:text-primary-hover -my-1 inline-flex min-h-8 shrink-0 items-center self-start rounded-md font-semibold @max-[260px]:my-0 @max-[260px]:ml-8"
              onClick={onToggle}
            >
              {say({
                key: open
                  ? "modules.training.routines.hideSets"
                  : "modules.training.routines.viewSets",
              })}
            </button>
          )}
        </div>
        <div className="pt-1 pl-8">
          {!(own && open) && <Summary step={step} context={context} />}
          <StepNote note={step.note} tone="muted" />
        </div>
        {own && open && <SetTable step={step} context={context} />}
      </section>
    </li>
  );
}

const COUNT: Record<SetKind, (count: number) => TrainingText> = {
  [SetKind.WarmUp]: (count) => ({
    key: "modules.training.routines.sets.warmUp",
    values: { count },
  }),
  [SetKind.Working]: (count) => ({
    key: "modules.training.routines.sets.working",
    values: { count },
  }),
};

/** One effort over a time or a distance, as a run is, reads without "1 ×". */
const isOneEffort = (targets: Targets) =>
  targets.distance !== undefined || targets.duration !== undefined;

/** The sets on a line or two, the recovery between them, and how many carry a note. */
function Summary({ step, context }: { step: Step; context: TargetContext }) {
  const say = useTrainingText();
  const breakText = useBreakText();
  const runs = workingRuns(step);
  const between = recoveryBetweenSets(step);
  const varies = between === "varies";
  const time = varies ? "" : breakText(between?.time ?? null);
  const notes = step.sets.filter(({ note }) => note !== null).length;
  const anyTarget = runs.some(({ targets }) => targetsText(targets, context) !== "");
  const lineOf = ({ count, targets }: (typeof runs)[number]) => {
    const text = targetsText(targets, context);
    if (text === "") {
      return say({ key: "modules.training.routines.sets.total", values: { count } });
    }
    return step.sets.length === 1 && isOneEffort(targets)
      ? text
      : say({
          key: "modules.training.routines.sets.run",
          values: { count: String(count), targets: text },
        });
  };
  return (
    <>
      <div className="flex flex-col tabular-nums">
        {(anyTarget || step.sets.length > 1) &&
          runs.map((run, index) => (
            // oxlint-disable-next-line react/no-array-index-key -- runs have no id and never reorder
            <div key={index}>
              <div>{lineOf(run)}</div>
              <EstimateLine targets={run.targets} context={context} tone="muted" />
            </div>
          ))}
        {!anyTarget && (
          <span className="text-text-muted">
            {say({ key: "modules.training.routines.noTargets" })}
          </span>
        )}
      </div>
      {(varies || time !== "" || notes > 0) && (
        <div className="text-text-muted flex flex-wrap gap-x-4 text-sm">
          {varies && <span>{say({ key: "modules.training.routines.sets.recoveryVaries" })}</span>}
          {time !== "" && (
            <span>{say({ key: "modules.training.routines.sets.recovery", values: { time } })}</span>
          )}
          {notes > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare aria-hidden className="size-4" />
              {say({ key: "modules.training.routines.sets.notes", values: { count: notes } })}
            </span>
          )}
        </div>
      )}
      {!varies && <StepNote note={between?.note ?? null} tone="muted" />}
    </>
  );
}
