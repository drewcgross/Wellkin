/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant A, "One form": a Focused task holding the whole routine. Every step
// is open in place, sets as a table, a series as a bracketed block with its rounds in its head.
// Reorder and membership through each step's menu. Exercises open from the picker sheet.
import { ActionMenu, FocusedTask } from "@wellkin/core/web";
import { Repeat } from "lucide-react";
import { useState } from "react";
import {
  exercise,
  type ExerciseStep,
  type MemberStep,
  type Routine,
  type SeriesStep,
  STEP_NAME,
  type Step,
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
  MEMBER_KINDS,
  newExerciseStep,
  newStep,
  ReadinessLine,
  RoutineDetails,
  stepMenu,
  t,
  updateStep,
} from "./shared.tsx";

export function VariantA(props: EditorProps) {
  const draft = useRoutineDraft(props);
  const { routine, set } = draft;
  const [picking, setPicking] = useState<{ series?: string } | null>(null);
  const add = (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => {
    if (kind === "exercise") setPicking(series ? { series } : {});
    else set(addStep(routine, newStep(kind), series));
  };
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
      <section aria-labelledby="a-steps" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 id="a-steps" className="text-xl">
            Steps
          </h3>
          <ReadinessLine routine={routine} />
        </div>
        {routine.steps.length > 0 && (
          <ol className="flex flex-col gap-3">
            {routine.steps.map((s, i) => (
              <li key={s.id}>
                <StepBlock routine={routine} step={s} number={i + 1} set={set} onAdd={add} />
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
            set(addStep(routine, newExerciseStep(ex), picking.series));
            setPicking(null);
          }}
        />
      )}
    </FocusedTask>
  );
}

interface BlockProps {
  routine: Routine;
  step: Step;
  number: number | string;
  set: (r: Routine) => void;
  onAdd: (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => void;
  inSeries?: boolean;
}

function StepHead({
  number,
  title,
  children,
  menu,
}: {
  number: number | string;
  title: string;
  children?: React.ReactNode;
  menu: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2">
      <span
        aria-hidden
        className="text-text-muted mt-0.5 w-6 shrink-0 text-right text-sm tabular-nums"
      >
        {number}
      </span>
      <div className="flex min-w-0 grow flex-col">
        <h4 className="font-semibold">{title}</h4>
        {children}
      </div>
      {menu}
    </div>
  );
}

function StepBlock({ routine, step, number, set, onAdd, inSeries = false }: BlockProps) {
  const menu = (
    <ActionMenu label={t(`Actions for step ${number}`)} items={stepMenu(routine, step.id, set)} />
  );
  const change = <S extends Step>(next: S) => set(updateStep<S>(routine, step.id, () => next));
  const frame = inSeries ? "py-2" : "border-border bg-surface rounded-lg border p-3";
  if (step.kind === "series")
    return (
      <SeriesBlock
        routine={routine}
        step={step}
        number={number}
        set={set}
        onAdd={onAdd}
        menu={menu}
      />
    );
  if (step.kind === "exercise") {
    const ex = exercise(step.exerciseId);
    return (
      <div className={`flex flex-col gap-2 ${frame}`}>
        <StepHead number={number} title={ex.name} menu={menu}>
          <span className="text-text-muted text-sm">{ex.activity}</span>
          <ExerciseIndications ex={ex} />
        </StepHead>
        <div className="flex flex-col gap-2 pl-8">
          {inSeries ? (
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
          )}
          <StepNote
            value={step.note}
            onChange={(note) => change<ExerciseStep>({ ...step, note })}
          />
        </div>
      </div>
    );
  }
  if (step.kind === "note")
    return (
      <div className={`flex flex-col gap-2 ${frame}`}>
        <StepHead number={number} title="Note" menu={menu} />
        <div className="pl-8">
          <NoteStepField step={step} onChange={change} />
        </div>
      </div>
    );
  return (
    <div className={`flex flex-col gap-2 ${frame}`}>
      <StepHead number={number} title={STEP_NAME[step.kind]} menu={menu} />
      <div className="pl-8">
        <TimedFields step={step} onChange={change} />
      </div>
    </div>
  );
}

function SeriesBlock({
  routine,
  step,
  number,
  set,
  onAdd,
  menu,
}: Omit<BlockProps, "step"> & { step: SeriesStep; menu: React.ReactNode }) {
  const change = (next: SeriesStep) => set(updateStep<SeriesStep>(routine, step.id, () => next));
  const roundsId = `rounds-${step.id}`;
  return (
    <div className="border-border bg-surface rounded-lg border p-3">
      <div className="flex items-start gap-2">
        <span
          aria-hidden
          className="text-text-muted mt-0.5 w-6 shrink-0 text-right text-sm tabular-nums"
        >
          {number}
        </span>
        <div className="flex grow flex-wrap items-center gap-x-3 gap-y-1">
          <h4 className="flex items-center gap-1 font-semibold">
            <Repeat aria-hidden className="size-4" />
            Series
          </h4>
          <label htmlFor={roundsId} className="sr-only">
            Rounds
          </label>
          <span className="flex items-center gap-2">
            <input
              id={roundsId}
              type="number"
              min={1}
              value={step.rounds}
              onChange={(event) =>
                change({ ...step, rounds: Math.max(1, Number(event.target.value) || 1) })
              }
              className="border-border-strong bg-surface min-h-11 w-16 rounded-lg border px-2"
            />
            <span aria-hidden>rounds</span>
          </span>
        </div>
        {menu}
      </div>
      <div className="border-primary mt-2 ml-8 flex flex-col border-l-4 pl-3">
        {step.steps.length === 0 && (
          <p className="text-text-muted py-2 text-sm">Add the exercises each round repeats.</p>
        )}
        <ol className="divide-border flex flex-col divide-y">
          {step.steps.map((m: MemberStep, i) => (
            <li key={m.id}>
              <StepBlock
                routine={routine}
                step={m}
                number={`${number}${String.fromCharCode(97 + i)}`}
                set={set}
                onAdd={onAdd}
                inSeries
              />
            </li>
          ))}
        </ol>
        <AddStepChoices
          kinds={MEMBER_KINDS}
          label="Add to series"
          onChoose={(kind) => onAdd(kind, step.id)}
        />
      </div>
      <div className="mt-2 flex flex-col gap-2 pl-8">
        {step.rounds > 1 && (
          <RecoveryField
            between="rounds"
            value={step.recovery}
            onChange={(recovery) => change({ ...step, recovery })}
          />
        )}
        <StepNote
          value={step.note}
          label="Note for the series"
          onChange={(note) => change({ ...step, note })}
        />
      </div>
    </div>
  );
}
