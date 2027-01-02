import { MessageSquare } from "lucide-react";
import { type ExerciseSet, type ExerciseStep, SetKind } from "../../routine/routine-document.ts";
import { numberedSets, recoveryAfter } from "../../routine/set-summary.ts";
import { TARGET_FIELDS, type TargetField } from "../../routine/targets.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { useBreakText } from "./break-text.ts";
import { NotStated, SPACE, StepNote, WholeWords } from "./step-parts.tsx";
import { type TargetContext, loadDisplay, targetCell } from "./target-text.ts";
import { useNarrowPage } from "./use-narrow-page.ts";

/** Column widths as drawn, in parts: the set's name, a field's values, and the recovery. */
const PARTS = {
  wide: { set: 24, recovery: 26, field: 18, repetitions: 20, "reps-in-reserve": 12 },
  narrow: { set: 26, recovery: 20.5, field: 21.5, repetitions: 21.5, "reps-in-reserve": 10.5 },
} as const;

const CELL =
  "py-2 pr-1 pl-0 last:pr-0 sm:pr-2 @max-[327px]:text-xs @max-[260px]:pr-0.5 text-left align-top";

/** The fields any of the sets aims at, each a column . */
const fieldsOf = ({ sets }: ExerciseStep): TargetField[] =>
  TARGET_FIELDS.filter((field) => sets.some(({ targets }) => targets[field] !== undefined));

/** Every set of an exercise in a table: what each aims at, and the recovery after it. */
export function SetTable({
  step,
  context,
  isInColumn = false,
}: {
  step: ExerciseStep;
  context: TargetContext;
  /** In a column as narrow as a phone on a page of any width. */
  isInColumn?: boolean;
}) {
  const say = useTrainingText();
  const isNarrowPage = useNarrowPage();
  const narrow = isInColumn || isNarrowPage;
  const fields = fieldsOf(step);
  const sets = numberedSets(step);
  const recovery = step.sets.some((_, index) => recoveryAfter(step, index) !== null);
  const parts = narrow ? PARTS.narrow : PARTS.wide;
  const widths = [
    parts.set,
    ...fields.map((field) =>
      field === "repetitions" || field === "reps-in-reserve" ? parts[field] : parts.field,
    ),
    ...(recovery ? [parts.recovery] : []),
  ];
  const total = widths.reduce((sum, width) => sum + width, 0);
  const { symbol } = loadDisplay(context.unitSystem);
  const headings: TrainingText[] = [
    { key: "modules.training.routines.set" },
    ...fields.map((field) => headingOf(field, symbol)),
    ...(recovery
      ? [
          {
            key: narrow
              ? "modules.training.routines.column.recovery"
              : "modules.training.routines.column.recoveryAfter",
          } as const,
        ]
      : []),
  ];
  return (
    <div
      className={`overflow-x-auto pt-1 ${isInColumn ? "" : "sm:pl-8"}`}
      // On a narrow page it may scroll, so the keyboard must reach it.
      {...(narrow && {
        role: "region",
        "aria-label": say({ key: "modules.training.routines.sets" }),
        tabIndex: 0,
      })}
    >
      <table
        className={`w-full table-fixed border-separate border-spacing-0 text-sm tabular-nums @max-[327px]:table-auto ${isInColumn ? "" : "sm:text-base"}`}
      >
        <colgroup>
          {widths.map((width, index) => (
            // oxlint-disable-next-line react/no-array-index-key -- a column is its place
            <col key={index} style={{ width: `${(width / total) * 100}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {headings.map((heading) => (
              <th
                key={heading.key}
                scope="col"
                className={`text-text-muted font-body text-sm font-medium ${CELL}`}
              >
                {say(heading)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sets.map(({ set, number }, index) => (
            <SetRows
              key={set.id}
              set={set}
              name={say({
                key:
                  set.kind === SetKind.WarmUp
                    ? "modules.training.routines.set.warmUp"
                    : "modules.training.routines.set.working",
                values: { number: String(number) },
              })}
              step={step}
              index={index}
              fields={fields}
              recovery={recovery}
              context={context}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A load's unit is in its heading; the other fields' values carry theirs. */
function headingOf(field: TargetField, unit: string): TrainingText {
  if (field === "load") return { key: "modules.training.routines.column.load", values: { unit } };
  if (field === "assistance") {
    return { key: "modules.training.routines.column.assistance", values: { unit } };
  }
  return { key: `modules.training.routines.column.${field}` };
}

/** A set's row, and under it the set's note in full. */
function SetRows({
  set,
  name,
  step,
  index,
  fields,
  recovery,
  context,
}: {
  set: ExerciseSet;
  name: string;
  step: ExerciseStep;
  index: number;
  fields: readonly TargetField[];
  recovery: boolean;
  context: TargetContext;
}) {
  const say = useTrainingText();
  const breakText = useBreakText();
  const after = recoveryAfter(step, index);
  const next = step.sets[index + 1];
  // A stronger rule ends the warm-up sets; the last row has none.
  const rule =
    next === undefined
      ? ""
      : `border-b ${set.kind === SetKind.WarmUp && next.kind !== SetKind.WarmUp ? "border-border-strong" : "border-border"}`;
  const cell = `${CELL} ${set.note === null ? rule : ""}`;
  return (
    <>
      <tr>
        <th
          scope="row"
          className={`font-body font-semibold ${set.kind === SetKind.WarmUp ? "text-text-muted" : "text-text"} ${cell}`}
        >
          <WholeWords>{name}</WholeWords>
        </th>
        {fields.map((field) => (
          <td key={field} className={`break-words ${cell}`}>
            {targetCell(set.targets, field, context) ?? <NotStated />}
          </td>
        ))}
        {recovery && (
          <td className={cell}>
            {breakText(after?.time ?? null) || <NotStated />}
            <StepNote note={after?.note ?? null} tone="muted" />
          </td>
        )}
      </tr>
      {set.note !== null && (
        <tr>
          <td className={rule} />
          <td
            colSpan={fields.length + (recovery ? 1 : 0)}
            className={`pt-0 pr-2 pb-2 pl-0 text-sm ${rule}`}
          >
            <span className="flex gap-1.5">
              <span className="text-text-muted pt-0.5">
                <MessageSquare aria-hidden className="size-4" />
              </span>
              <span className="min-w-0 break-words whitespace-pre-line">
                <strong className="font-semibold">
                  {say({ key: "modules.training.routines.set.note", values: { set: name } })}
                </strong>
                {SPACE}
                {set.note}
              </span>
            </span>
          </td>
        </tr>
      )}
    </>
  );
}
