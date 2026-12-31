import { ActionMenu, MessagesUnder } from "@wellkin/core/web";
import { CornerDownRight } from "lucide-react";
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { distanceDisplay } from "../../../routine/distance-display.ts";
import { SetKind } from "../../../routine/routine-document.ts";
import type { TargetField } from "../../../routine/targets.ts";
import { useTrainingText } from "../../training-text.ts";
import { loadDisplay, targetCell } from "../target-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { contextOf, isInSeries, useEditor } from "./editor-context.ts";
import { RecoveryNote, SetCell, SetNote, SetRecovery } from "./set-cells.tsx";
import { fieldIn, isTime, type SetColumn, type SetRows, useColumnHeading } from "./set-rows.ts";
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
  {
    isTight,
    isRounds,
    isHeldRep,
    hasPace,
  }: { isTight: boolean; isRounds: boolean; isHeldRep: boolean; hasPace: boolean },
  shown: readonly string[],
): string {
  // Beside repetitions a time takes a line of its own where it must, so both can be narrow.
  if (isHeldRep && (column.kind === "aim" || column.field === "hold")) return "minmax(40px, 1fr)";
  const needed = shown.map(widthOf).join(", ");
  if (column.kind === "aim") {
    if (hasPace) return "minmax(0, 1fr)";
    // What short repetitions leave goes to a range beside them.
    const usual = `${isTight ? 72 : 96}px`;
    return needed === ""
      ? `minmax(${usual}, 1fr)`
      : `minmax(min(${usual}, max(40px, ${needed})), 1fr)`;
  }
  if (column.field === "pace") return "minmax(0, 1.4fr)";
  if (column.field === "reps-in-reserve") return `minmax(32px, max(36px, ${needed}))`;
  // Rounds leave room to keep the heading clear of the next.
  const least = isTight ? 44 : isRounds ? 72 : 64;
  return column.field === "load" || column.field === "assistance"
    ? `minmax(44px, max(${least}px, ${needed}))`
    : "minmax(68px, 1fr)";
}

/**
 * Where a set's values go when a time of theirs needs a line of its own: each time from its
 * heading to the end, and what follows it on the next line, under its heading. `times` says which
 * of the columns hold one.
 */
function placeAround(times: readonly boolean[]) {
  let line = 1;
  let isStarted = false;
  return times.map((hasTime, index) => {
    if (!hasTime) {
      isStarted = true;
      return { gridArea: `${line} / ${index + 2}` };
    }
    if (isStarted) line += 1;
    const own = line;
    line += 1;
    isStarted = false;
    // The set's menu ends the first line.
    return { gridArea: `${own} / ${index + 2} / auto / ${own === 1 ? -2 : -1}` };
  });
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
  const editor = useEditor();
  const { width, view } = editor;
  const headingOf = useColumnHeading(step);
  const { rows, columns } = sets;
  const { ref, overruns } = useTimesOverrun();
  const isTight = width === "tight";
  const isRounds = isInSeries(editor.draft, step);
  const first = isRounds ? (isTight ? "44px" : "52px") : isTight ? "28px" : "32px";
  const context = contextOf(editor, step);
  const hasColumn = (field: TargetField) =>
    columns.some((column) => column.kind === "field" && column.field === field);
  const shape = { isTight, isRounds, isHeldRep: hasColumn("hold"), hasPace: hasColumn("pace") };
  /** What the column's cells hold; nothing for one of sets that aim at different things. */
  const shownIn = (column: SetColumn): string[] => {
    const field = column.kind === "aim" ? sets.aimField : column.field;
    if (field === null) return [];
    return rows.map(({ set }) =>
      (targetCell(set.targets, field, context) ?? "").replaceAll("\u2060", ""),
    );
  };
  const tracks = columns.map((column) => trackOf(column, shape, shownIn(column)));
  // Under a set's first field, past its number and the gap after it.
  const underFields = { paddingInlineStart: `calc(${first} + 4px)` };
  // A range is long, one of times most: smaller text keeps it whole on the narrowest phone. A
  // series leaves less room still, so its list also goes into the card's padding.
  const hasRanges = columns.some((column) => shownIn(column).some((text) => text.includes("–")));
  const isCrowded = isTight && isRounds && hasRanges;
  const textSize = isCrowded || (isTight && sets.hasTimes) ? "text-sm" : "";
  const gridTemplateColumns = [first, ...tracks, "44px"].join(" ");
  /** The unit a column's heading ends in. */
  const unitOf = (field: TargetField | null) => {
    if (field === "load" || field === "assistance") return loadDisplay(view.unitSystem).symbol;
    return field === "distance" ? distanceDisplay(context, context).symbol : null;
  };
  const headingIn = (column: SetColumn) => {
    const field = column.kind === "aim" ? sets.aimField : column.field;
    const unit = unitOf(field);
    // In a narrow column the unit takes a line of its own.
    if (field !== null && unit !== null && (isTight || overruns))
      return (
        <>
          {say(TARGET_LABEL[field])}
          <br />
          {say({ key: "modules.training.routines.editor.unitHeading", values: { unit } })}
        </>
      );
    return say(column.kind === "aim" ? sets.aimHeading : headingOf(column.field));
  };
  return (
    <div ref={ref} className={isCrowded ? "-mx-2.5" : ""}>
      <div
        aria-hidden
        className={`text-text-muted grid items-end gap-x-1 px-1 pb-1 leading-tight font-semibold whitespace-nowrap *:text-sm/tight ${textSize}`}
        style={{ gridTemplateColumns }}
      >
        <span>{say(sets.nameHeading)}</span>
        {columns.map((column) => (
          <span key={keyOf(column)} className="ps-1.5">
            {headingIn(column)}
          </span>
        ))}
        <span />
      </div>
      <ul className="flex flex-col">
        {rows.map((row) => {
          const isWarmUp = row.kind === SetKind.WarmUp;
          const times = columns.map((column) => isTime(fieldIn(row, column)));
          const isSplit = overruns && times.includes(true);
          const places = isSplit ? placeAround(times) : [];
          return (
            <li
              key={row.set.id}
              className={`px-1 ${row.isAfterWarmUps ? "border-border mt-2 border-t pt-2" : ""}`}
            >
              <LineOfFields indent={underFields}>
                {(under) => (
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
                        data-time={times[index] ? index : undefined}
                        className="flex min-h-11 min-w-0 flex-col justify-center"
                        style={places[index]}
                      >
                        <MessagesUnder place={under} order={index}>
                          <SetCell step={step} row={row} column={column} sets={sets} fills />
                        </MessagesUnder>
                      </div>
                    ))}
                    <div style={isSplit ? { gridArea: "1 / -2" } : undefined}>
                      {row.menu.length > 0 && (
                        <ActionMenu label={actionsForText(row)} items={row.menu} />
                      )}
                    </div>
                  </div>
                )}
              </LineOfFields>
              {row.isNoteOpen && (
                <div className="pb-2" style={underFields}>
                  <SetNote row={row} sets={sets} />
                </div>
              )}
              {sets.hasRecovery && !row.isLast && (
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
              {row.isRecoveryNoteShown && (
                <div className="py-2" style={underFields}>
                  <RecoveryNote step={step} row={row} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * A set's fields, and under them their messages, which take the line's width: a column is too
 * narrow for one, and two side by side would print over each other.
 */
function LineOfFields({
  indent,
  children,
}: {
  indent: CSSProperties;
  children: (under: HTMLElement | null) => ReactNode;
}) {
  const [under, setUnder] = useState<HTMLElement | null>(null);
  return (
    <>
      {children(under)}
      <div ref={setUnder} className="flex flex-col gap-1 pt-1 empty:hidden" style={indent} />
    </>
  );
}
