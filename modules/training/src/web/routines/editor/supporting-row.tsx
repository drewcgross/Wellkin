import { FieldLook, TextAreaField, TimeField, TimeKind } from "@wellkin/core/web";
import { type ReactNode, useState } from "react";
import { LONG_NOTE_MAX, NOTE_MAX, StepKind } from "../../../routine/routine-document.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { SUPPORTING_ICON } from "../supporting-step.tsx";
import { isTooLong } from "./draft-readiness.ts";
import type { DraftSupporting } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inSupportingStep } from "./editor-state.ts";
import { NoteField } from "./note-field.tsx";
import { StepMenu } from "./step-menu.tsx";
import { LONGEST_HOURS, tooLongATime } from "./target-fields.tsx";
import { timeTargetOf, timeValueOf, tooLong } from "./target-entry.ts";
import { instructionField, keepText, noteField, timeField } from "./unusable-text.ts";

type Timed = Exclude<DraftSupporting, { kind: typeof StepKind.Instruction }>;
type Instruction = Extract<DraftSupporting, { kind: typeof StepKind.Instruction }>;

/** What a bare number means: a rest is short, a warm-up or cooldown goes on for minutes. */
const TIME_KIND = {
  [StepKind.WarmUp]: TimeKind.Minutes,
  [StepKind.Cooldown]: TimeKind.Minutes,
  [StepKind.Rest]: TimeKind.Recovery,
} as const satisfies Record<Timed["kind"], TimeKind>;

// The room at its end matches a card's padding, so every step's menu is on one line.
const SPACING = {
  wide: "gap-3 ps-3 pe-5",
  narrow: "gap-2 ps-1 pe-4",
  tight: "gap-1 ps-1 pe-3",
} as const;

/** A warm-up, cooldown, rest or instruction: a quiet row between the numbered cards. */
export function SupportingRow({
  step,
  isInSeries = false,
}: {
  step: DraftSupporting;
  /** Among a series' exercises, on a line of its own like theirs. */
  isInSeries?: boolean;
}) {
  return step.kind === StepKind.Instruction ? (
    <InstructionRow step={step} isInSeries={isInSeries} />
  ) : (
    <TimedRow step={step} isInSeries={isInSeries} />
  );
}

/** The step's icon, name and menu, around its field; `below` is what stands under them. */
function Row({
  step,
  isInSeries,
  onAddNote,
  below,
  children,
}: {
  step: DraftSupporting;
  isInSeries: boolean;
  onAddNote?: (() => void) | undefined;
  below?: ReactNode;
  children?: ReactNode;
}) {
  const { width, nameOf, marked } = useEditor();
  const Icon = SUPPORTING_ICON[step.kind];
  const name = nameOf(step);
  return (
    <li className={isInSeries ? "border-border border-t py-1.5" : undefined}>
      <div
        data-step={step.id}
        role="group"
        aria-label={name}
        tabIndex={-1}
        className={`scroll-mb-24 rounded-lg ${isInSeries && marked === step.id ? "outline-primary outline-2" : ""}`}
      >
        <div className={`flex items-start ${isInSeries ? "gap-2" : SPACING[width]}`}>
          <span className="text-text-muted inline-flex w-7 shrink-0 justify-center pt-3">
            <Icon aria-hidden className="size-5" />
          </span>
          {/* The field says its name itself, so this is only seen. */}
          <span
            aria-hidden
            className={`shrink-0 pt-2.5 font-semibold ${width === "wide" && !isInSeries ? "w-24" : "w-20"}`}
          >
            {name}
          </span>
          <div className="min-w-0 flex-1">{children}</div>
          <div className="shrink-0">
            <StepMenu step={step} onAddNote={onAddNote} />
          </div>
        </div>
        {below}
      </div>
    </li>
  );
}

function TimedRow({ step, isInSeries }: { step: Timed; isInSeries: boolean }) {
  const editor = useEditor();
  const [isNoteOpen, setNoteOpen] = useState(false);
  const name = timeField(step.id);
  const label = {
    key: `modules.training.routines.step.${step.kind}`,
  } as const satisfies TrainingText;
  const hasNote = step.note !== null || isNoteOpen;
  const change = (next: Partial<Pick<Timed, "time" | "note">>) =>
    inSupportingStep(step.id, (current) =>
      current.kind === StepKind.Instruction ? current : { ...current, ...next },
    );
  return (
    <Row
      step={step}
      isInSeries={isInSeries}
      onAddNote={
        hasNote
          ? undefined
          : () => {
              setNoteOpen(true);
              editor.focusNext(noteField(step.id));
            }
      }
      below={
        hasNote && (
          <div className="ps-10 pt-1 pb-2">
            <NoteField
              name={noteField(step.id)}
              label={{ key: `modules.training.routines.editor.stepNote.${step.kind}` }}
              labelHidden
              value={step.note ?? ""}
              max={NOTE_MAX}
              onChange={(note) => {
                // Emptied, it stays open to be written again.
                setNoteOpen(true);
                editor.change(change({ note: note === "" ? null : note }));
              }}
            />
          </div>
        )
      }
    >
      <TimeField
        key={`${editor.generation}`}
        name={name}
        label={label}
        labelHidden
        look={FieldLook.Inline}
        kind={TIME_KIND[step.kind]}
        value={timeValueOf(step.time)}
        onChange={(time) =>
          editor.change((draft) =>
            keepText(change({ time: timeTargetOf(time) })(draft), name, null),
          )
        }
        defaultInvalidText={editor.draft.unusable[name]}
        onInvalidChange={(text) => editor.change((draft) => keepText(draft, name, text))}
        error={editor.broken.has(name) ? tooLongATime(LONGEST_HOURS) : undefined}
      />
    </Row>
  );
}

function InstructionRow({ step, isInSeries }: { step: Instruction; isInSeries: boolean }) {
  const say = useTrainingText();
  const editor = useEditor();
  const text = step.text ?? "";
  const field = (
    <TextAreaField
      name={instructionField(step.id)}
      label={{ key: "modules.training.routines.step.instruction" } satisfies TrainingText}
      labelHidden
      look={FieldLook.Inline}
      rows={1}
      placeholder={say({ key: "modules.training.routines.editor.writeInstruction" })}
      value={text}
      onChange={({ target }) =>
        editor.change(
          inSupportingStep(step.id, (current) =>
            current.kind === StepKind.Instruction
              ? { ...current, text: target.value === "" ? null : target.value }
              : current,
          ),
        )
      }
      missing={
        text.trim() === ""
          ? ({ key: "modules.training.routines.editor.instruction.missing" } satisfies TrainingText)
          : undefined
      }
      error={isTooLong(text, LONG_NOTE_MAX) ? tooLong(LONG_NOTE_MAX) : undefined}
    />
  );
  // Beside its name there is no room to write on a phone or in a series, so it goes under it.
  return editor.width === "wide" && !isInSeries ? (
    <Row step={step} isInSeries={isInSeries}>
      {field}
    </Row>
  ) : (
    <Row
      step={step}
      isInSeries={isInSeries}
      below={<div className="ps-10 pe-1 pt-1">{field}</div>}
    />
  );
}
