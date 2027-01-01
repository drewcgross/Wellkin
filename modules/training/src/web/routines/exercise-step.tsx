import { MessageSquare } from "lucide-react";
import { useId } from "react";
import { type ExerciseStep as Step, SetKind } from "../../routine/routine-document.ts";
import { hasOwnSets, recoveryBetweenSets, setsOf, workingRuns } from "../../routine/set-summary.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { useBreakText } from "./break-text.ts";
import { LibraryNotices } from "./library-notice.tsx";
import { useRunText } from "./run-text.ts";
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
            <LibraryNotices step={step} nameId={`${id}-name`} view={view} />
            <NotListed needs={view.notListedOf(step.exerciseId)} />
            {own && <SetCounts step={step} />}
          </div>
          {own && <SetsToggle nameId={`${id}-name`} open={open} onToggle={onToggle} />}
        </div>
        <div className="pt-1 pl-8">
          {!(own && open) && <SetsSummary step={step} context={context} />}
          <StepNote note={step.note} tone="muted" />
        </div>
        {own && open && <SetTable step={step} context={context} />}
      </section>
    </li>
  );
}

/** Shows or hides the table of an exercise's own sets. */
export function SetsToggle({
  nameId,
  open,
  onToggle,
}: {
  /** The element that names the exercise. */
  nameId: string;
  open: boolean;
  onToggle: () => void;
}) {
  const say = useTrainingText();
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-describedby={nameId}
      className="text-primary hover:text-primary-hover -my-1 inline-flex min-h-8 shrink-0 items-center self-start rounded-md font-semibold @max-[260px]:my-0 @max-[260px]:ml-8"
      onClick={onToggle}
    >
      {say({
        key: open ? "modules.training.routines.hideSets" : "modules.training.routines.viewSets",
      })}
    </button>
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

/** How many warm-up and working sets it has, where they are its own. */
export function SetCounts({ step }: { step: Step }) {
  const say = useTrainingText();
  return (
    <span className="text-text-muted text-sm">
      {([SetKind.WarmUp, SetKind.Working] as const)
        .flatMap((kind) => {
          const count = setsOf(step, kind).length;
          return count === 0 ? [] : unbroken(say(COUNT[kind](count)));
        })
        .join(" · ")}
    </span>
  );
}

/** The sets on a line or two, the recovery between them, and how many carry a note. */
export function SetsSummary({
  step,
  context,
  before,
}: {
  step: Step;
  context: TargetContext;
  /** Said before the recovery, on its line. */
  before?: string | undefined;
}) {
  const say = useTrainingText();
  const breakText = useBreakText();
  const runs = workingRuns(step);
  const between = recoveryBetweenSets(step);
  const varies = between === "varies";
  const time = varies ? "" : breakText(between?.time ?? null);
  const recovery = varies
    ? say({ key: "modules.training.routines.sets.recoveryVaries" })
    : time === ""
      ? undefined
      : say({ key: "modules.training.routines.sets.recovery", values: { time } });
  const notes = step.sets.filter(({ note }) => note !== null).length;
  const anyTarget = runs.some(({ targets }) => targetsText(targets, context) !== "");
  const lineOf = useRunText(step, context);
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
      {(before !== undefined || varies || time !== "" || notes > 0) && (
        <div className="text-text-muted flex flex-wrap gap-x-4 text-sm">
          {(before !== undefined || recovery !== undefined) && (
            <span>{[before, recovery].filter((said) => said !== undefined).join(" · ")}</span>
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
