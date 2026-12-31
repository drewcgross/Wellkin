import { ActionMenu } from "@wellkin/core/web";
import { CornerDownRight } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { SetKind } from "../../../routine/routine-document.ts";
import { useTrainingText } from "../../training-text.ts";
import { loadDisplay, targetCell } from "../target-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { SetCell, SetNote, SetRecovery } from "./set-cells.tsx";
import { Aim } from "./set-aim.ts";
import { type SetColumn, type SetRows, useColumnHeading } from "./set-rows.ts";
import { actionsForText, setName } from "./set-text.ts";
import { TARGET_LABEL } from "./target-fields.tsx";

const keyOf = (column: SetColumn) => (column.kind === "aim" ? "aim" : column.field);

/** The width `text` takes in a field, whose padding is 14px; a mark takes half a digit's. */
function widthOf(text: string): string {
  const marks = text.replaceAll(/[^.,:]/gu, "").length;
  return `${text.length - marks / 2}ch + 14px`;
}

/** The width of each column, in a phone's few pixels: what its values need, the aim the rest. */
function trackOf(
  column: SetColumn,
  { isTight, isHeldRep }: { isTight: boolean; isHeldRep: boolean },
  shown: readonly string[],
): string {
  // Beside repetitions a time takes a line of its own where it must, so both can be narrow.
  if (isHeldRep && (column.kind === "aim" || column.field === "hold")) return "minmax(40px, 1fr)";
  if (column.kind === "aim") return `minmax(${isTight ? 72 : 96}px, 1fr)`;
  const needed = shown.map(widthOf).join(", ");
  if (column.field === "reps-in-reserve") return `minmax(32px, max(36px, ${needed}))`;
  return column.field === "load" || column.field === "assistance"
    ? `minmax(44px, max(${isTight ? 44 : 64}px, ${needed}))`
    : "minmax(68px, 1fr)";
}

/**
 * Where a set's value goes when its time, in the column `time`, needs a line of its own: the
 * time from its heading to the end, and what follows it on the next line, each under its heading.
 */
function placeAround(time: number, index: number) {
  const line = time === 0 ? 1 : 2;
  if (index < time) return { gridArea: `1 / ${index + 2}` };
  if (index > time) return { gridArea: `${line + 1} / ${index + 2}` };
  // The set's menu ends the first line.
  return { gridArea: `${line} / ${index + 2} / auto / ${line === 1 ? -2 : -1}` };
}

/** The gap between columns, in pixels. */
const GAP = 4;

/**
 * Whether a time, wide enough for the longest range, runs out of its column in the list `ref`
 * holds. It depends on the screen, the text size and what the other columns hold, so it is
 * measured before the list paints, and again as any of them changes.
 */
function useTimesOverrun() {
  const ref = useRef<HTMLDivElement>(null);
  const [overruns, setOverruns] = useState(false);
  useLayoutEffect(() => {
    const list = ref.current;
    const headings = list?.firstElementChild;
    if (!list || !headings) return undefined;
    // Each time with its column's heading, which is as wide as the column.
    const times = [...list.querySelectorAll<HTMLElement>("[data-time]")].flatMap((cell) => {
      const input = cell.querySelector("input");
      const heading = headings.children[Number(cell.dataset["time"]) + 1];
      return input && heading ? [{ input, heading }] : [];
    });
    const measure = () =>
      setOverruns(
        times.some(
          ({ input, heading }) =>
            input.getBoundingClientRect().width >= heading.getBoundingClientRect().width + GAP,
        ),
      );
    measure();
    // Under reduced motion a column takes its new width just after the render that changes it.
    const observer = new ResizeObserver(measure);
    for (const { heading } of times) observer.observe(heading);
    return () => observer.disconnect();
  });
  return { ref, overruns };
}

/**
 * An open step's sets on a phone: a line for each, its recovery and its note under it. Where a
 * time doesn't fit its column it takes the line, and the set's other values the next one.
 */
export function SetList({ step, sets }: { step: DraftExercise; sets: SetRows }) {
  const say = useTrainingText();
  const { width, view } = useEditor();
  const headingOf = useColumnHeading();
  const { rows, columns } = sets;
  const { ref, overruns } = useTimesOverrun();
  const isTight = width === "tight";
  const first = isTight ? "28px" : "32px";
  const context = view.contextOf(step, false);
  const isHeldRep = columns.some((column) => column.kind === "field" && column.field === "hold");
  const tracks = columns.map((column) =>
    trackOf(
      column,
      { isTight, isHeldRep },
      rows.map(({ set }) =>
        column.kind === "aim" ? "" : (targetCell(set.targets, column.field, context) ?? ""),
      ),
    ),
  );
  // Under a set's first field, past its number and the gap after it.
  const underFields = { paddingInlineStart: `calc(${first} + 4px)` };
  // A range of times is long: smaller text keeps it whole on the narrowest phone.
  const textSize = isTight && sets.hasTimes ? "text-sm" : "";
  const gridTemplateColumns = [first, ...tracks, "44px"].join(" ");
  const unit = loadDisplay(view.unitSystem).symbol;
  return (
    <div ref={ref}>
      <div
        aria-hidden
        className={`text-text-muted grid items-end gap-x-1 px-1 pb-1 leading-tight font-semibold whitespace-nowrap *:text-sm/tight ${textSize}`}
        style={{ gridTemplateColumns }}
      >
        <span>{say({ key: "modules.training.routines.set" })}</span>
        {columns.map((column) => (
          <span key={keyOf(column)} className="ps-1.5">
            {column.kind === "aim" ? (
              say(sets.aimHeading)
            ) : (isTight || overruns) &&
              (column.field === "load" || column.field === "assistance") ? (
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
          // The column of its time, if it has one: what it aims at, or how long to hold each rep.
          const time = columns.findIndex((column) =>
            column.kind === "aim"
              ? row.aim === Aim.Time
              : column.field === "hold" && row.aim === Aim.Reps,
          );
          const isSplit = overruns && time >= 0;
          return (
            <li
              key={row.set.id}
              className={`px-1 ${row.isAfterWarmUps ? "border-border mt-2 border-t pt-2" : ""}`}
            >
              <div
                className={`grid items-start gap-x-1 ${textSize}`}
                style={{ gridTemplateColumns }}
              >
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
                {columns.map((column, index) => (
                  <div
                    key={keyOf(column)}
                    data-time={index === time ? index : undefined}
                    className="flex min-h-11 min-w-0 flex-col justify-center"
                    style={isSplit ? placeAround(time, index) : undefined}
                  >
                    <SetCell step={step} row={row} column={column} sets={sets} fills />
                  </div>
                ))}
                <div style={isSplit ? { gridArea: "1 / -2" } : undefined}>
                  <ActionMenu label={actionsForText(row)} items={row.menu} />
                </div>
              </div>
              {row.isNoteOpen && (
                <div className="pb-2" style={underFields}>
                  <SetNote row={row} sets={sets} />
                </div>
              )}
              {!row.isLast && (
                <div
                  className="text-text-muted flex flex-wrap items-start gap-x-2 text-sm"
                  style={underFields}
                >
                  <span aria-hidden className="flex min-h-11 items-center gap-1">
                    <CornerDownRight className="size-3" />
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
