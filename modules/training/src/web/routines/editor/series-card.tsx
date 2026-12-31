import {
  AddAction,
  FieldLook,
  TimeField,
  TimeKind,
  type TimeSteps,
  UnitPosition,
} from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { useId, useState } from "react";
import { NOTE_MAX, StepKind } from "../../../routine/routine-document.ts";
import { seriesShapeOf } from "../../../routine/series-shape.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { numbered } from "../step-letters.ts";
import { DraftField } from "./draft-field.tsx";
import type { DraftSeries } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inSeries } from "./editor-state.ts";
import { NoteField, StepNoteField } from "./note-field.tsx";
import { SeriesExerciseRow } from "./series-exercise-row.tsx";
import { changeRoundRecovery, hasRoom } from "./series-operations.ts";
import { resizeRounds } from "./series-rounds.ts";
import { isNoteShown } from "./step-notes.ts";
import { StepMenu } from "./step-menu.tsx";
import { SupportingRow } from "./supporting-row.tsx";
import { LONGEST_HOURS, tooLongATime } from "./target-fields.tsx";
import { roundsEntry, timeTargetOf, timeValueOf } from "./target-entry.ts";
import {
  addToSeriesField,
  keepText,
  noteField,
  recoveryField,
  recoveryNoteField,
  roundsField,
} from "./unusable-text.ts";

const PADDING = { wide: "px-5 pt-5 pb-4", narrow: "px-4 pt-4 pb-3", tight: "px-3 py-4" } as const;

/**
 * A series on Evergreen: its rounds and the recovery between them, beside its steps or on a phone
 * over them. An outline marks the one exercises are added to now, or one still empty.
 */
export function SeriesCard({ step, number }: { step: DraftSeries; number: number }) {
  const say = useTrainingText();
  const id = useId();
  const editor = useEditor();
  const [isNoteOpen, setNoteOpen] = useState(false);
  const isWide = editor.width === "wide";
  const isAddingHere = editor.addingTo === step.id;
  // A rest or an instruction alone gives a round nothing to do.
  const isEmpty = !step.steps.some(({ kind }) => kind === StepKind.Exercise);
  const hasNote = step.note !== null || isNoteOpen;
  const ring =
    isAddingHere || editor.marked === step.id
      ? "outline-primary outline-3 outline-offset-3"
      : isEmpty
        ? "outline-warning outline-3 outline-offset-2"
        : "";
  const members = (
    <div className="min-w-0">
      <ul>
        {isEmpty && (
          <li className="border-border flex items-start gap-2 border-t py-4 font-semibold">
            <CircleAlert aria-hidden className="text-selected mt-0.75 size-4.5 shrink-0" />
            {say({ key: "modules.training.routines.editor.emptySeries" })}
          </li>
        )}
        {numbered(step.steps, number).map(({ member, label }) =>
          member.kind === StepKind.Exercise ? (
            <SeriesExerciseRow key={member.id} id={member.id} label={label} />
          ) : (
            <SupportingRow key={member.id} step={member} isInSeries />
          ),
        )}
      </ul>
      {hasNote && (
        <div className="border-border border-t pt-3 pb-3">
          <NoteField
            name={noteField(step.id)}
            label={{ key: "modules.training.routines.editor.seriesNote" }}
            value={step.note ?? ""}
            max={NOTE_MAX}
            onChange={(note) => {
              // Emptied, it stays open to be written again.
              setNoteOpen(true);
              editor.change(
                inSeries(step.id, (series) => ({ ...series, note: note === "" ? null : note })),
              );
            }}
          />
        </div>
      )}
      <div className="border-border border-t pt-2">
        {/* While the library adds here, "Adding here" says so already. */}
        {hasRoom(step) && !(isAddingHere && editor.isLibraryOpen) && (
          <AddAction
            name={addToSeriesField(step.id)}
            label={{ key: "modules.training.routines.editor.addToSeries" } satisfies TrainingText}
            onClick={() => editor.addToSeries(step.id)}
          />
        )}
      </div>
    </div>
  );
  return (
    // The outline is drawn on the page, so it is outside the card's colours.
    <li className={`rounded-2xl ${ring}`}>
      <section
        data-step={step.id}
        tabIndex={-1}
        aria-labelledby={`${id}-number ${id}-name`}
        className={`surface-brand surface-brand-tokens scroll-my-2 rounded-2xl ${PADDING[editor.width]}`}
      >
        <div className="flex items-start gap-2">
          <span
            id={`${id}-number`}
            className="text-text-muted w-6 shrink-0 pt-0.5 font-semibold tabular-nums"
          >
            {number}
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <h3 id={`${id}-name`} className="text-lg leading-snug font-bold text-inherit">
              {editor.nameOf(step)}
            </h3>
            {isAddingHere && (
              <span className="bg-selected text-brand-surface inline-flex min-h-7 items-center rounded-full px-2.5 text-sm font-semibold">
                {say({ key: "modules.training.routines.editor.addingHere" })}
              </span>
            )}
          </div>
          <div className="-mt-2.5">
            <StepMenu
              step={step}
              onAddNote={
                hasNote
                  ? undefined
                  : () => {
                      setNoteOpen(true);
                      editor.focusNext(noteField(step.id));
                    }
              }
            />
          </div>
        </div>
        {isWide ? (
          <div className="mt-3 grid grid-cols-[240px_minmax(0,1fr)] gap-8 pl-8">
            <div className="flex flex-col gap-5">
              <Rounds step={step} />
              <div className="border-border border-t" />
              <RoundRecovery step={step} />
            </div>
            {members}
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            <Rounds step={step} />
            <RoundRecovery step={step} />
            {members}
          </div>
        )}
      </section>
    </li>
  );
}

/** How many rounds, and how to go through them. */
function Rounds({ step }: { step: DraftSeries }) {
  const say = useTrainingText();
  const editor = useEditor();
  const name = roundsField(step.id);
  const shape = seriesShapeOf(step.steps, (id) => editor.view.exerciseOf(id)?.activityKind ?? null);
  const size =
    editor.width === "wide" ? "[&_input]:text-5xl" : "[&_input]:text-4xl [&_input]:min-h-14";
  return (
    <div className="flex flex-col gap-1">
      <DraftField
        name={name}
        label={{ key: "modules.training.routines.editor.rounds" } satisfies TrainingText}
        labelHidden
        look={FieldLook.Inline}
        className={`[&_input]:font-heading [&_input]:h-auto [&_input]:text-center [&_input]:leading-tight [&_input]:font-bold [&_span]:self-end [&_span]:pb-1 [&_span]:text-xl ${size}`}
        unit={say({
          key: "modules.training.routines.series.rounds",
          values: { count: step.rounds },
        })}
        unitPosition={UnitPosition.Outside}
        unitInLabel={false}
        chars="value"
        inputMode="numeric"
        shown={String(step.rounds)}
        invalidText={editor.draft.unusable[name]}
        read={roundsEntry.read}
        onValue={(rounds) =>
          editor.change((draft) =>
            keepText(
              inSeries(step.id, (series) => resizeRounds(series, rounds))(draft),
              name,
              null,
            ),
          )
        }
        onUnusable={(typed) => editor.change((draft) => keepText(draft, name, typed))}
      />
      <p className="text-text-muted">
        {say({ key: `modules.training.routines.series.${shape}.hint` })}
      </p>
    </div>
  );
}

const STEPS: TimeSteps = {
  less: { key: "modules.training.routines.editor.lessRecovery" },
  more: { key: "modules.training.routines.editor.moreRecovery" },
};

/** The recovery between rounds, once there is one or the user asks to add it. */
function RoundRecovery({ step }: { step: DraftSeries }) {
  const editor = useEditor();
  const [isOpen, setOpen] = useState(false);
  const name = recoveryField(step.id);
  const noteName = recoveryNoteField(step.id);
  const hasNote = isNoteShown(editor, noteName, step.recovery?.note);
  if (step.recovery === null && !isOpen && !hasNote && editor.draft.unusable[name] === undefined) {
    return (
      <AddAction
        className="self-start"
        label={{ key: "modules.training.routines.editor.addRecovery" } satisfies TrainingText}
        onClick={() => {
          setOpen(true);
          editor.focusNext(name);
        }}
      />
    );
  }
  return (
    <div>
      <TimeField
        key={`${editor.generation}`}
        name={name}
        label={{ key: "modules.training.routines.series.recovery" } satisfies TrainingText}
        look={FieldLook.Inline}
        // Beside the steps, the field gives way to the buttons.
        className={`[&_input]:font-heading [&_label]:text-text-muted gap-0 [&_input]:text-2xl [&_input]:font-bold [&_label]:font-normal ${editor.width === "wide" ? "[&_input]:max-w-38" : ""}`}
        kind={TimeKind.Recovery}
        steps={STEPS}
        value={timeValueOf(step.recovery?.time)}
        onChange={(time) => {
          // Emptied, it stays open to be filled in again.
          setOpen(true);
          editor.change((draft) =>
            keepText(
              inSeries(step.id, (series) =>
                changeRoundRecovery(series, { time: timeTargetOf(time) }),
              )(draft),
              name,
              null,
            ),
          );
        }}
        defaultInvalidText={editor.draft.unusable[name]}
        onInvalidChange={(text) => {
          setOpen(true);
          editor.change((draft) => keepText(draft, name, text));
        }}
        error={editor.broken.has(name) ? tooLongATime(LONGEST_HOURS) : undefined}
      />
      {hasNote && (
        <div className="pt-2">
          <StepNoteField
            name={noteName}
            label={{ key: "modules.training.routines.editor.recoveryNote" }}
            note={step.recovery?.note ?? null}
            onChange={(note) =>
              editor.change(inSeries(step.id, (series) => changeRoundRecovery(series, { note })))
            }
          />
        </div>
      )}
    </div>
  );
}
