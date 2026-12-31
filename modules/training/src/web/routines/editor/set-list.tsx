import { ActionMenu } from "@wellkin/core/web";
import { CornerDownRight } from "lucide-react";
import { SetKind } from "../../../routine/routine-document.ts";
import { useTrainingText } from "../../training-text.ts";
import { loadDisplay } from "../target-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { SetCell, SetNote, SetRecovery } from "./set-cells.tsx";
import { type SetColumn, type SetRows, useColumnHeading } from "./set-rows.ts";
import { actionsForText, setName } from "./set-text.ts";
import { TARGET_LABEL } from "./target-fields.tsx";

const keyOf = (column: SetColumn) => (column.kind === "aim" ? "aim" : column.field);

const LOAD_TRACK = { true: "44px", false: "68px" };

/** The width of each column, in a phone's few pixels: what its values need, the aim the rest. */
function trackOf(column: SetColumn, isTight: boolean, hasTimes: boolean): string {
  if (column.kind === "aim") {
    // A range of times, `10:00–12:30`, needs its room whatever the rest take.
    return hasTimes ? "calc(11ch + 14px)" : `minmax(${isTight ? 84 : 96}px, 1fr)`;
  }
  if (column.field === "reps-in-reserve") return "36px";
  return column.field === "load" || column.field === "assistance"
    ? LOAD_TRACK[`${isTight}`]
    : "minmax(68px, 1fr)";
}

/** An open step's sets on a phone: a line for each, its recovery and its note under it. */
export function SetList({ step, sets }: { step: DraftExercise; sets: SetRows }) {
  const say = useTrainingText();
  const { width, view } = useEditor();
  const headingOf = useColumnHeading();
  const { rows, columns } = sets;
  const isTight = width === "tight";
  const first = isTight ? "28px" : "32px";
  const tracks = columns.map((column) => trackOf(column, isTight, sets.hasTimes));
  const gridTemplateColumns = [first, ...tracks, "44px"].join(" ");
  const unit = loadDisplay(view.unitSystem).symbol;
  return (
    <div>
      <div
        aria-hidden
        className="text-text-muted grid items-end gap-x-1 px-1 pb-1 text-sm leading-tight font-semibold whitespace-nowrap"
        style={{ gridTemplateColumns }}
      >
        <span>{say({ key: "modules.training.routines.set" })}</span>
        {columns.map((column) => (
          <span key={keyOf(column)} className="ps-1.5">
            {column.kind === "aim" ? (
              say(sets.aimHeading)
            ) : isTight && (column.field === "load" || column.field === "assistance") ? (
              <>
                {say(TARGET_LABEL[column.field])}
                <br />
                {say({ key: "modules.training.routines.editor.unitHeading", values: { unit } })}
              </>
            ) : (
              say(headingOf(column))
            )}
          </span>
        ))}
        <span />
      </div>
      <ul className="flex flex-col">
        {rows.map((row) => {
          const isWarmUp = row.kind === SetKind.WarmUp;
          return (
            <li
              key={row.set.id}
              className={`px-1 ${row.isAfterWarmUps ? "border-border mt-2 border-t pt-2" : ""}`}
            >
              <div className="grid items-start gap-x-1" style={{ gridTemplateColumns }}>
                <span
                  className={`inline-flex min-h-11 items-center ${isWarmUp ? "text-text-muted font-semibold" : "text-text-strong font-bold"}`}
                >
                  <span aria-hidden>
                    {isWarmUp
                      ? say({
                          key: "modules.training.routines.editor.shortWarmUp",
                          values: { number: String(row.number) },
                        })
                      : row.number}
                  </span>
                  <span className="sr-only">{say(setName(row))}</span>
                </span>
                {columns.map((column) => (
                  <div
                    key={keyOf(column)}
                    className="flex min-h-11 min-w-0 flex-col justify-center"
                  >
                    <SetCell step={step} row={row} column={column} sets={sets} fills />
                  </div>
                ))}
                <ActionMenu label={actionsForText(row)} items={row.menu} />
              </div>
              {row.isNoteOpen && (
                <div className="pb-2" style={{ paddingInlineStart: first }}>
                  <SetNote row={row} sets={sets} />
                </div>
              )}
              {!row.isLast && (
                <div className="text-text-muted flex flex-wrap items-start gap-x-2 ps-9 text-sm">
                  <span aria-hidden className="flex min-h-11 items-center gap-2">
                    <CornerDownRight className="size-4" />
                    {say({ key: "modules.training.routines.column.recovery" })}
                  </span>
                  <div>
                    <SetRecovery step={step} row={row} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
