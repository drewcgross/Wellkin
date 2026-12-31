import { type ReactNode, useId } from "react";
import {
  type SeriesExercise,
  type SeriesMember,
  type SeriesStep as Series,
  StepKind,
  TargetsPer,
} from "../../routine/routine-document.ts";
import { seriesShapeOf } from "../../routine/series-shape.ts";
import type { Targets } from "../../routine/targets.ts";
import { useTrainingText } from "../training-text.ts";
import { useBreakText } from "./break-text.ts";
import {
  EachSide,
  EstimateLine,
  ExerciseName,
  NotListed,
  NotStated,
  SPACE,
  StepNote,
} from "./step-parts.tsx";
import type { StepView } from "./step-view.ts";
import { SUPPORTING_ICON, SupportingValue } from "./supporting-step.tsx";
import { targetsText } from "./target-text.ts";

/** From this many, a narrow page says again at the end what follows the last. */
const LONG_SERIES = 7;

/**
 * A repeated series: how many rounds and the recovery between them, kept in sight beside its
 * members, each numbered under the series' own number.
 */
export function SeriesStep({
  step,
  number,
  view,
  heading: Heading = "h4",
  actions,
}: {
  step: Series;
  number: number;
  view: StepView;
  /** The level of its heading, under the heading its steps stand below. */
  heading?: "h3" | "h4";
  /** What can be done to it, at the end of its heading's row. */
  actions?: ReactNode;
}) {
  const say = useTrainingText();
  const breakText = useBreakText();
  const id = useId();
  const shape = seriesShapeOf(
    step.steps,
    (exerciseId) => view.exerciseOf(exerciseId)?.activityKind ?? null,
  );
  const recovery = breakText(step.recovery?.time ?? null);
  return (
    <li>
      <section
        aria-labelledby={`${id}-number ${id}-name`}
        className="surface-brand surface-brand-tokens rounded-2xl p-4 sm:p-5 @max-[260px]:px-2.5"
      >
        <div className="flex gap-2">
          <span
            id={`${id}-number`}
            className="text-accent-border w-6 shrink-0 pt-0.5 font-semibold"
          >
            {number}
          </span>
          <Heading id={`${id}-name`} className="flex-1 text-lg leading-[1.35] text-inherit">
            {say({ key: `modules.training.routines.series.${shape}` })}
          </Heading>
          {actions}
        </div>
        <div className="sm:pl-8">
          <StepNote note={step.note} tone="brand" />
        </div>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:gap-8 sm:pl-8">
          <div className="flex flex-col gap-4 sm:sticky sm:top-6 sm:w-53 sm:shrink-0 sm:self-start">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-4xl leading-[1.1] font-bold sm:text-5xl">
                  {step.rounds}
                </span>
                {SPACE}
                <span className="text-xl">
                  {say({
                    key: "modules.training.routines.series.rounds",
                    values: { count: step.rounds },
                  })}
                </span>
              </div>
              {step.steps.length > 1 && (
                <p className="text-accent-border mt-1">
                  {say({ key: `modules.training.routines.series.${shape}.hint` })}
                </p>
              )}
            </div>
            {step.recovery !== null && (
              <div>
                <div className="text-accent-border">
                  {say({ key: "modules.training.routines.series.recovery" })}
                </div>
                <div className="font-heading text-2xl leading-[1.3] font-bold">
                  {recovery || <NotStated />}
                </div>
                <StepNote note={step.recovery.note} tone="brand" />
              </div>
            )}
          </div>
          <ol className="border-border min-w-0 self-stretch border-b sm:flex-1 sm:self-start">
            {numbered(step.steps, number).map(({ member, label }) =>
              member.kind === StepKind.Exercise ? (
                <Member
                  key={member.id}
                  step={member}
                  label={label}
                  view={view}
                  heading={Heading === "h3" ? "h4" : "h5"}
                />
              ) : (
                <Between key={member.id} step={member} />
              ),
            )}
            {step.steps.length === 0 && (
              <li className="border-border border-t py-3">
                {say({ key: "modules.training.routines.series.empty" })}
              </li>
            )}
          </ol>
        </div>
        {step.steps.length >= LONG_SERIES && (
          <p className="text-accent-border mt-3 sm:hidden">
            {say(
              recovery
                ? {
                    key: "modules.training.routines.series.thenRecover",
                    values: { time: recovery },
                  }
                : { key: "modules.training.routines.series.thenNext" },
            )}
          </p>
        )}
      </section>
    </li>
  );
}

/** a, b … z, aa, ab …: a series may hold more exercises than there are letters. */
const letterOf = (index: number): string =>
  (index < 26 ? "" : letterOf(Math.floor(index / 26) - 1)) + String.fromCharCode(97 + (index % 26));

/** Each member with its letter under the series' number ("2a"); breaks and instructions have none. */
function numbered(members: readonly SeriesMember[], number: number) {
  let exercises = 0;
  return members.map((member) => ({
    member,
    label: member.kind === StepKind.Exercise ? `${number}${letterOf(exercises++)}` : "",
  }));
}

function Member({
  step,
  label,
  view,
  heading: Heading,
}: {
  step: SeriesExercise;
  label: string;
  view: StepView;
  heading: "h4" | "h5";
}) {
  const say = useTrainingText();
  const context = view.contextOf(step, true);
  const shown = (targets: Targets) => (
    <>
      {targetsText(targets, context) || (
        <span className="text-text-muted">
          {say({ key: "modules.training.routines.noTargets" })}
        </span>
      )}
      <EstimateLine targets={targets} context={context} tone="brand" />
    </>
  );
  return (
    <li className="border-border border-t py-3">
      <div className="flex flex-col gap-x-3 gap-y-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div className="flex min-w-0 gap-2">
          <span className="text-accent-border w-6 shrink-0 font-semibold">{label}</span>
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Heading className="min-w-0 text-base leading-[1.35] font-bold break-words text-inherit">
                <ExerciseName exercise={view.exerciseOf(step.exerciseId)} />
              </Heading>
              <EachSide meaning={step.meaning} tone="brand" />
            </div>
            <NotListed needs={view.notListedOf(step.exerciseId)} />
          </div>
        </div>
        <div className="pl-8 tabular-nums sm:max-w-1/2 sm:shrink-0 sm:pl-0 sm:text-right">
          {step.prescription.per === TargetsPer.EveryRound
            ? shown(step.prescription.targets)
            : step.prescription.rounds.map((targets, index) => (
                // Rounds have no id: a round is its place in the series.
                // oxlint-disable-next-line react/no-array-index-key -- rounds never reorder here
                <div key={index} className="flex gap-3 sm:justify-end">
                  <span className="text-accent-border whitespace-nowrap">
                    {say({
                      key: "modules.training.routines.series.round",
                      values: { number: String(index + 1) },
                    })}
                  </span>
                  <span className="min-w-29 text-left">{shown(targets)}</span>
                </div>
              ))}
        </div>
      </div>
      <div className="pl-8">
        <StepNote note={step.note} tone="brand" />
      </div>
    </li>
  );
}

/** A rest or an instruction between a series' exercises. */
function Between({ step }: { step: Exclude<SeriesMember, SeriesExercise> }) {
  const say = useTrainingText();
  const Icon = SUPPORTING_ICON[step.kind];
  return (
    <li className="border-border flex gap-2 border-t py-3">
      <span className="text-accent-border w-6 shrink-0 pt-0.5">
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
        <span className="font-semibold">
          {say({ key: `modules.training.routines.step.${step.kind}` })}
        </span>
        <div className="min-w-0 tabular-nums">
          <SupportingValue step={step} />
          {step.kind !== StepKind.Instruction && <StepNote note={step.note} tone="brand" />}
        </div>
      </div>
    </li>
  );
}
