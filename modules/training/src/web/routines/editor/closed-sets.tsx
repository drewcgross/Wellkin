import { CircleAlert, MessageSquare } from "lucide-react";
import { SetKind } from "../../../routine/routine-document.ts";
import { recoveryBetweenSets, runsOf } from "../../../routine/set-summary.ts";
import { useTrainingText } from "../../training-text.ts";
import { useBreakText } from "../break-text.ts";
import { useRunText } from "../run-text.ts";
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
  const { draft } = editor;
  const runText = useRunText(step, contextOf(editor, step));
  const runs = [SetKind.WarmUp, SetKind.Working].flatMap((kind) =>
    runsOf(step, kind).map((run) => ({ ...run, isWarmUp: kind === SetKind.WarmUp })),
  );
  const shown = runs.length > LINES ? runs.slice(0, LINES - 1) : runs;
  const more = runs.length - shown.length;
  const between = recoveryBetweenSets(step);
  const time = between === "varies" ? "" : breakText(between?.time ?? null);
  const notes = step.sets.filter(({ note }) => note !== null).length;
  const toFixHere = toFix(draft).filter((left) => left.step?.id === step.id).length;
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-0.5 tabular-nums">
        {shown.map((run, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- runs have no id and never reorder
          <li key={index} className={run.isWarmUp ? "text-text-muted" : undefined}>
            {run.isWarmUp
              ? say({
                  key: "modules.training.routines.editor.warmUpRun",
                  values: { run: runText(run) },
                })
              : runText(run)}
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
      {toFixHere > 0 && (
        <p className="text-error flex items-center gap-1 text-sm font-semibold">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {say({
            key: "modules.training.routines.editor.valuesToFix",
            values: { count: toFixHere },
          })}
        </p>
      )}
    </div>
  );
}
