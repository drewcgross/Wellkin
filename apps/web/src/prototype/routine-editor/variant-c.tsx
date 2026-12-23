/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant C, "Read, then edit a step": a Focused task where the routine reads as
// its prescription, one compact line per set group, a series as "3 rounds of". Each step has
// Edit, which opens that step's full editor in a sheet (the set table), and its menu. Adding an
// exercise picks it, then opens its sheet straight away.
import { ActionMenu, Button, FocusedTask, Sheet } from "@wellkin/core/web";
import { Repeat } from "lucide-react";
import { useState } from "react";
import {
  durationText,
  exercise,
  type ExerciseStep,
  type MemberStep,
  type Routine,
  type SeriesStep,
  type SetP,
  setsSummary,
  setText,
  STEP_NAME,
  type Step,
  targetText,
} from "./data.ts";
import { type EditorProps, useRoutineDraft } from "./editor.tsx";
import {
  MemberPrescription,
  NoteStepField,
  RecoveryField,
  SetTable,
  StepNote,
  TimedFields,
} from "./parts.tsx";
import {
  ADD_KINDS,
  AddStepChoices,
  addStep,
  ExerciseIndications,
  ExercisePicker,
  findStep,
  MEMBER_KINDS,
  newExerciseStep,
  newStep,
  ReadinessLine,
  RoutineDetails,
  seriesOf,
  stepMenu,
  t,
  updateStep,
} from "./shared.tsx";

export function VariantC(props: EditorProps) {
  const draft = useRoutineDraft(props);
  const { routine, set } = draft;
  const [picking, setPicking] = useState<{ series?: string } | null>(null);
  const [editing, setEditing] = useState<{ id: string; before: Routine } | null>(null);
  const edit = (id: string, before: Routine = routine) => setEditing({ id, before });
  const add = (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => {
    if (kind === "exercise") {
      setPicking(series ? { series } : {});
      return;
    }
    const s = newStep(kind);
    set(addStep(routine, s, series));
    if (kind !== "series") edit(s.id);
  };
  const editingStep = editing ? findStep(routine, editing.id) : null;
  return (
    <FocusedTask
      heading={draft.heading}
      back={draft.back}
      dirty={draft.dirty}
      saving={false}
      submitLabel={t("Save")}
      onSubmit={draft.submit}
    >
      <RoutineDetails routine={routine} onChange={draft.patch} nameError={draft.nameError} />
      <section aria-labelledby="c-steps" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 id="c-steps" className="text-xl">
            Steps
          </h3>
          <ReadinessLine routine={routine} />
        </div>
        {routine.steps.length > 0 && (
          <ol className="border-border bg-surface divide-border divide-y rounded-lg border">
            {routine.steps.map((s, i) => (
              <li key={s.id}>
                <ReadStep
                  routine={routine}
                  step={s}
                  number={i + 1}
                  set={set}
                  onEdit={edit}
                  onAdd={add}
                />
              </li>
            ))}
          </ol>
        )}
        <AddStepChoices kinds={ADD_KINDS} label="Add a step" onChoose={(kind) => add(kind)} />
      </section>
      {picking && (
        <ExercisePicker
          onClose={() => setPicking(null)}
          onPick={(ex) => {
            const s = newExerciseStep(ex);
            const before = routine;
            set(addStep(routine, s, picking.series));
            setPicking(null);
            edit(s.id, before);
          }}
        />
      )}
      {editing && editingStep && (
        <StepSheet
          routine={routine}
          step={editingStep}
          set={set}
          unsaved={JSON.stringify(routine) !== JSON.stringify(editing.before)}
          onDone={() => setEditing(null)}
          onCancel={() => {
            set(editing.before);
            setEditing(null);
          }}
        />
      )}
    </FocusedTask>
  );
}

const title = (s: Step) =>
  s.kind === "exercise" ? exercise(s.exerciseId).name : STEP_NAME[s.kind];

function Lines({ step }: { step: Step }) {
  if (step.kind === "exercise") {
    const ex = exercise(step.exerciseId);
    return (
      <>
        {setsSummary(ex, step.sets).map((line, i) => (
          <span key={i} className="block">
            {line}
          </span>
        ))}
        {step.recovery && step.sets.length > 1 && (
          <span className="text-text-muted block text-sm">
            Recovery {durationText(step.recovery)} between sets
          </span>
        )}
      </>
    );
  }
  if (step.kind === "note")
    return <span className="block whitespace-pre-line">{step.note || "Empty note"}</span>;
  if (step.kind === "series") return null;
  return (
    <span className="block">
      {step.duration ? targetText("time", step.duration) : "No duration"}
    </span>
  );
}

function ReadStep({
  routine,
  step,
  number,
  set,
  onEdit,
  onAdd,
  member = false,
}: {
  routine: Routine;
  step: Step;
  number: number | string;
  set: (r: Routine) => void;
  onEdit: (id: string) => void;
  onAdd: (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => void;
  member?: boolean;
}) {
  const actions = (
    <div className="flex shrink-0 items-center">
      <Button
        variant="link"
        aria-label={`Edit ${title(step)}, step ${number}`}
        onClick={() => onEdit(step.id)}
      >
        Edit
      </Button>
      <ActionMenu label={t(`Actions for step ${number}`)} items={stepMenu(routine, step.id, set)} />
    </div>
  );
  if (step.kind === "series")
    return (
      <ReadSeries
        routine={routine}
        step={step}
        number={number}
        set={set}
        onEdit={onEdit}
        onAdd={onAdd}
        actions={actions}
      />
    );
  const ex = step.kind === "exercise" ? exercise(step.exerciseId) : null;
  return (
    <div className={`flex items-start gap-3 ${member ? "py-2" : "px-3 py-2"}`}>
      <span
        aria-hidden
        className="text-text-muted mt-0.5 w-6 shrink-0 text-right text-sm tabular-nums"
      >
        {number}
      </span>
      <div className="flex min-w-0 grow flex-col">
        <span className="font-semibold">{title(step)}</span>
        {ex && <ExerciseIndications ex={ex} />}
        <span className="text-sm">
          {member && step.kind === "exercise" ? (
            setText(exercise(step.exerciseId), step.sets[0] as SetP)
          ) : (
            <Lines step={step} />
          )}
        </span>
        {"note" in step && step.kind !== "note" && step.note && (
          <span className="text-text-muted text-sm italic">{step.note}</span>
        )}
      </div>
      {actions}
    </div>
  );
}

function ReadSeries({
  routine,
  step,
  number,
  set,
  onEdit,
  onAdd,
  actions,
}: {
  routine: Routine;
  step: SeriesStep;
  number: number | string;
  set: (r: Routine) => void;
  onEdit: (id: string) => void;
  onAdd: (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => void;
  actions: React.ReactNode;
}) {
  return (
    <div className="px-3 py-2">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="text-text-muted mt-0.5 w-6 shrink-0 text-right text-sm tabular-nums"
        >
          {number}
        </span>
        <div className="flex grow flex-col">
          <span className="flex items-center gap-1 font-semibold">
            <Repeat aria-hidden className="size-4" />
            {step.rounds} rounds of
          </span>
          {step.note && <span className="text-text-muted text-sm italic">{step.note}</span>}
        </div>
        {actions}
      </div>
      <ol className="border-primary divide-border mt-1 ml-9 divide-y border-l-4 pl-3">
        {step.steps.map((m: MemberStep, i) => (
          <li key={m.id}>
            <ReadStep
              routine={routine}
              step={m}
              number={`${number}${String.fromCharCode(97 + i)}`}
              set={set}
              onEdit={onEdit}
              onAdd={onAdd}
              member
            />
          </li>
        ))}
        <li className="py-1">
          <AddStepChoices
            kinds={MEMBER_KINDS}
            label="Add to series"
            onChoose={(kind) => onAdd(kind, step.id)}
          />
        </li>
      </ol>
      <p className="text-text-muted mt-1 ml-9 text-sm">
        {step.rounds > 1
          ? step.recovery
            ? `Recovery ${durationText(step.recovery)} between rounds`
            : "No recovery between rounds"
          : "Once through"}
      </p>
    </div>
  );
}

function StepSheet({
  routine,
  step,
  set,
  unsaved,
  onDone,
  onCancel,
}: {
  routine: Routine;
  step: Step;
  set: (r: Routine) => void;
  unsaved: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const change = <S extends Step>(next: S) => set(updateStep<S>(routine, step.id, () => next));
  const series = seriesOf(routine, step.id);
  const ex = step.kind === "exercise" ? exercise(step.exerciseId) : null;
  return (
    <Sheet
      title={title(step)}
      description={
        series ? `In a series of ${series.rounds} rounds: the same every round.` : undefined
      }
      unsaved={unsaved}
      onClose={onCancel}
    >
      <div className="flex flex-col gap-4">
        {ex && <ExerciseIndications ex={ex} />}
        {step.kind === "exercise" &&
          ex &&
          (series ? (
            <MemberPrescription ex={ex} step={step} onChange={(s) => change<ExerciseStep>(s)} />
          ) : (
            <>
              <SetTable ex={ex} step={step} onChange={(s) => change<ExerciseStep>(s)} />
              {step.sets.length > 1 && (
                <RecoveryField
                  between="sets"
                  value={step.recovery}
                  onChange={(recovery) => change<ExerciseStep>({ ...step, recovery })}
                />
              )}
            </>
          ))}
        {step.kind === "exercise" && (
          <StepNote
            value={step.note}
            onChange={(note) => change<ExerciseStep>({ ...step, note })}
          />
        )}
        {(step.kind === "warmup" || step.kind === "cooldown" || step.kind === "rest") && (
          <TimedFields step={step} onChange={change} />
        )}
        {step.kind === "note" && <NoteStepField step={step} onChange={change} />}
        {step.kind === "series" && (
          <>
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Rounds</span>
              <input
                type="number"
                min={1}
                value={step.rounds}
                onChange={(event) =>
                  change<SeriesStep>({
                    ...step,
                    rounds: Math.max(1, Number(event.target.value) || 1),
                  })
                }
                className="border-border-strong bg-surface min-h-11 w-20 rounded-lg border px-2"
              />
            </label>
            {step.rounds > 1 && (
              <RecoveryField
                between="rounds"
                value={step.recovery}
                onChange={(recovery) => change<SeriesStep>({ ...step, recovery })}
              />
            )}
            <StepNote
              value={step.note}
              label="Note for the series"
              onChange={(note) => change<SeriesStep>({ ...step, note })}
            />
          </>
        )}
        <div className="flex gap-3">
          <Button onClick={onDone}>Done</Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
