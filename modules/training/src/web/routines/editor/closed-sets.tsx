import { CircleAlert, MessageSquare } from "lucide-react";
import { SetKind } from "../../../routine/routine-document.ts";
import { recoveryAfter, recoveryBetweenSets, runsOf } from "../../../routine/set-summary.ts";
import { useTrainingText } from "../../training-text.ts";
import { useBreakText } from "../break-text.ts";
import { useRunText } from "../run-text.ts";
import { targetsText } from "../target-text.ts";
import { toFix } from "./draft-readiness.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { contextOf, useEditor } from "./editor-context.ts";

/** The lines a closed step has room for; past them its last says how many more there are. */
const LINES = 6;

/** A closed step's sets: a line for each run of the same targets, warm-ups first, as done. */
export function ClosedSets({ step }: { step: DraftExercise }) {
  const say = useTrainingText();
  const breakText = useBreakText();
  const editor = useEditor();
  const runText = useRunText(step, contextOf(editor, step));
  const runs = [SetKind.WarmUp, SetKind.Working].flatMap((kind) =>
    runsOf(step, kind).map((run) => ({ ...run, isWarmUp: kind === SetKind.WarmUp })),
  );
  const between = recoveryBetweenSets(step);
  const time = between === "varies" ? "" : breakText(between?.time ?? null);
  const notes = step.sets
    .flatMap(({ note }, index) => [note, recoveryAfter(step, index)?.note ?? null])
    .filter((note) => note !== null).length;
  return (
    <div className="flex flex-col gap-2">
      <Lines
        lines={runs.map((run) =>
          run.isWarmUp
            ? {
                isMuted: true,
                text: say({
                  key: "modules.training.routines.editor.warmUpRun",
                  values: { run: runText(run) },
                }),
              }
            : { text: runText(run) },
        )}
      />
      {(between === "varies" || time !== "" || notes > 0) && (
        <p className="text-text-muted flex flex-wrap items-center gap-x-4 text-sm">
          {between === "varies" && (
            <span>{say({ key: "modules.training.routines.sets.recoveryVaries" })}</span>
          )}
          {time !== "" && (
            <span>{say({ key: "modules.training.routines.sets.recovery", values: { time } })}</span>
          )}
          {notes > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare aria-hidden className="size-4" />
              {say({ key: "modules.training.routines.sets.notes", values: { count: notes } })}
            </span>
          )}
        </p>
      )}
      <ValuesToFix stepId={step.id} />
    </div>
  );
}

/** The rounds of an exercise in a series that vary, closed: a line for each run of the same. */
export function ClosedRounds({ step }: { step: DraftExercise }) {
  const say = useTrainingText();
  const context = contextOf(useEditor(), step);
  const lines = runsOf(step, SetKind.Working).map(({ count, targets }, index, runs) => {
    const last = runs.slice(0, index + 1).reduce((rounds, run) => rounds + run.count, 0);
    const first = last - count + 1;
    const text =
      targetsText(targets, context) || say({ key: "modules.training.routines.noTargets" });
    return {
      text: say(
        count === 1
          ? {
              key: "modules.training.routines.editor.oneRoundRun",
              values: { number: String(first), targets: text },
            }
          : {
              key: "modules.training.routines.editor.roundsRun",
              values: { first: String(first), last: String(last), targets: text },
            },
      ),
    };
  });
  return (
    <div className="flex flex-col gap-2">
      <Lines lines={lines} />
      <ValuesToFix stepId={step.id} />
    </div>
  );
}

function Lines({ lines }: { lines: readonly { text: string; isMuted?: boolean }[] }) {
  const say = useTrainingText();
  const shown = lines.length > LINES ? lines.slice(0, LINES - 1) : lines;
  const more = lines.length - shown.length;
  return (
    <ul className="flex flex-col gap-0.5 tabular-nums">
      {shown.map(({ text, isMuted }, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- runs have no id and never reorder
        <li key={index} className={isMuted ? "text-text-muted" : undefined}>
          {text}
        </li>
      ))}
      {more > 0 && (
        <li>
          {say({
            key: "modules.training.routines.editor.moreRuns",
            values: { count: String(more) },
          })}
        </li>
      )}
    </ul>
  );
}

/** How many values of a closed step can't be saved. */
function ValuesToFix({ stepId }: { stepId: string }) {
  const say = useTrainingText();
  const { draft } = useEditor();
  const count = toFix(draft).filter(({ step }) => step?.id === stepId).length;
  if (count === 0) return null;
  return (
    <p className="text-error flex items-center gap-1 text-sm font-semibold">
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      {say({ key: "modules.training.routines.editor.valuesToFix", values: { count } })}
    </p>
  );
}
