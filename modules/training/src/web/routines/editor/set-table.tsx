import { ActionMenu } from "@wellkin/core/web";
import { Fragment, type ReactNode } from "react";
import { SetKind } from "../../../routine/routine-document.ts";
import { useTrainingText } from "../../training-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { NoteToggle, RecoveryNote, SetCell, SetNote, SetRecovery } from "./set-cells.tsx";
import { type SetRows, useColumnHeading } from "./set-rows.ts";
import { actionsForText, setName } from "./set-text.ts";

const HEADING = "text-text-muted pb-1 text-left text-sm font-semibold whitespace-nowrap";

/** An open step's sets as a table, a row for each, where there is room for one. */
export function SetTable({ step, sets }: { step: DraftExercise; sets: SetRows }) {
  const say = useTrainingText();
  const headingOf = useColumnHeading(step);
  const { rows, columns, hasRecovery } = sets;

  const width = columns.length + (hasRecovery ? 3 : 2);
  return (
    <table className="w-full border-separate border-spacing-0">
      <thead>
        <tr>
          <Heading className="ps-3 pe-3">{say(sets.nameHeading)}</Heading>
          {columns.map((column) => (
            <Heading key={column.kind === "aim" ? "aim" : column.field} className="pe-4">
              {say(column.kind === "aim" ? sets.aimHeading : headingOf(column.field))}
            </Heading>
          ))}
          {hasRecovery && (
            <Heading className="pe-3">
              {say({ key: "modules.training.routines.column.recoveryAfter" })}
            </Heading>
          )}
          <th scope="col">
            <span className="sr-only">
              {say({ key: "modules.training.routines.editor.actions" })}
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <Fragment key={row.set.id}>
            {row.isAfterWarmUps && (
              <tr aria-hidden>
                <td colSpan={width} className="py-1">
                  <div className="border-border border-t" />
                </td>
              </tr>
            )}
            <tr>
              <th scope="row" className="h-12 px-3 text-left align-top whitespace-nowrap">
                <span
                  className={`inline-flex min-h-11 items-center gap-1 ${row.kind === SetKind.WarmUp ? "text-text-muted font-semibold" : "text-text-strong font-bold"}`}
                >
                  {say(setName(row))}
                  <NoteToggle row={row} onToggle={sets.toggleNote} />
                </span>
              </th>
              {columns.map((column) => (
                <td key={column.kind === "aim" ? "aim" : column.field} className="pe-4 align-top">
                  <div className="flex min-h-11 flex-col justify-center">
                    <SetCell step={step} row={row} column={column} sets={sets} fills={false} />
                  </div>
                </td>
              ))}
              {hasRecovery && (
                <td className="pe-3 align-top">
                  {!row.isLast && <SetRecovery step={step} row={row} />}
                </td>
              )}
              <td className="p-0 text-right align-top">
                {row.menu.length > 0 && <ActionMenu label={actionsForText(row)} items={row.menu} />}
              </td>
            </tr>
            {row.isNoteOpen && (
              <tr>
                <td />
                <td colSpan={width - 1} className="pe-2 pb-2">
                  <SetNote row={row} sets={sets} />
                </td>
              </tr>
            )}
            {row.isRecoveryNoteShown && (
              <tr>
                <td />
                <td colSpan={width - 1} className="pe-2 pb-2">
                  <RecoveryNote step={step} row={row} />
                </td>
              </tr>
            )}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}

function Heading({ className, children }: { className: string; children: ReactNode }) {
  return (
    <th scope="col" className={`${HEADING} ${className}`}>
      {children}
    </th>
  );
}
