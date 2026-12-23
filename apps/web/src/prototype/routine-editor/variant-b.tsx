/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant B, "Outline and step": a wide Focused task (wider than Core's, a
// finding) with the routine's outline on the left and the chosen step's editor beside it, as
// List and detail inside a task. Narrow: they take turns, "All steps" leads back. The open step
// is in the address (`?step=`). Working sets default to "Same for every set" with a count.
import { ActionMenu, BackLink, Button, useLeaveTask } from "@wellkin/core/web";
import { ChevronRight, Repeat } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import {
  type Exercise,
  exercise,
  type ExerciseStep,
  FIELD_NAME,
  FIELD_ORDER,
  FIELD_SHORT,
  type Routine,
  type SeriesStep,
  type SetP,
  setsSummary,
  setText,
  STEP_NAME,
  type Step,
  durationText,
  newId,
} from "./data.ts";
import { type EditorProps, useRoutineDraft } from "./editor.tsx";
import { DurationField, NoteStepField, RecoveryField, StepNote } from "./parts.tsx";
import {
  ADD_KINDS,
  AddLink,
  AddStepChoices,
  addStep,
  ExerciseIndications,
  ExercisePicker,
  findStep,
  loadHint,
  MEMBER_KINDS,
  newExerciseStep,
  newStep,
  perSideHint,
  ReadinessLine,
  RoutineDetails,
  seriesOf,
  setTarget,
  stepMenu,
  t,
  TargetField,
  unitFor,
  updateSet,
  updateStep,
} from "./shared.tsx";

const DETAILS = "details";

export function VariantB(props: EditorProps) {
  const draft = useRoutineDraft(props);
  const { routine, set } = draft;
  const leave = useLeaveTask();
  const [params, setParams] = useSearchParams();
  const open = params.get("step");
  const choose = (id: string | null) =>
    setParams(
      (was) => {
        const next = new URLSearchParams(was);
        if (id) next.set("step", id);
        else next.delete("step");
        return next;
      },
      { replace: id !== null && open !== null },
    );
  const [picking, setPicking] = useState<{ series?: string } | null>(null);
  const add = (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => {
    if (kind === "exercise") {
      setPicking(series ? { series } : {});
      return;
    }
    const s = newStep(kind);
    set(addStep(routine, s, series));
    choose(s.id);
  };
  const shown = open === DETAILS ? null : open ? findStep(routine, open) : null;
  return (
    <div className="flex max-w-5xl flex-col gap-2 pb-4">
      <BackLink back={draft.back} />
      <h2 className="text-3xl">{draft.heading.key}</h2>
      <div className="grid gap-6 lg:grid-cols-[minmax(18rem,22rem)_1fr]">
        <nav
          aria-label="Routine outline"
          className={`${open ? "hidden lg:flex" : "flex"} flex-col gap-3`}
        >
          <ReadinessLine routine={routine} />
          <ul className="border-border bg-surface divide-border divide-y rounded-lg border">
            <OutlineRow
              selected={open === DETAILS}
              onClick={() => choose(DETAILS)}
              title={routine.name || "Untitled routine"}
              detail={routine.level || "Name, level, description and note"}
            />
            {routine.steps.map((s, i) => (
              <OutlineStep
                key={s.id}
                routine={routine}
                step={s}
                number={i + 1}
                open={open}
                choose={choose}
                set={set}
              />
            ))}
          </ul>
          <AddStepChoices kinds={ADD_KINDS} label="Add a step" onChoose={(kind) => add(kind)} />
        </nav>
        <section
          aria-label="Step"
          className={`${open ? "flex" : "hidden lg:flex"} min-w-0 flex-col gap-4`}
        >
          <button
            type="button"
            onClick={() => choose(null)}
            className="text-text-muted min-h-11 self-start lg:hidden"
          >
            ← All steps
          </button>
          {open === DETAILS || (!open && routine.steps.length === 0) ? (
            <>
              <h3 className="text-xl">Routine</h3>
              <RoutineDetails
                routine={routine}
                onChange={draft.patch}
                nameError={draft.nameError}
              />
            </>
          ) : shown ? (
            <StepPane routine={routine} step={shown} set={set} onAdd={add} choose={choose} />
          ) : (
            <p className="text-text-muted hidden lg:block">Choose a step to edit it.</p>
          )}
        </section>
      </div>
      <div className="border-border bg-bg sticky bottom-0 flex items-center gap-3 border-t py-3">
        <Button onClick={draft.submit}>Save</Button>
        <Button variant="secondary" onClick={() => leave(draft.back)}>
          Cancel
        </Button>
        {draft.dirty && <span className="text-text-muted text-sm">Unsaved changes</span>}
      </div>
      {picking && (
        <ExercisePicker
          onClose={() => setPicking(null)}
          onPick={(ex) => {
            const s = newExerciseStep(ex);
            set(addStep(routine, s, picking.series));
            setPicking(null);
            choose(s.id);
          }}
        />
      )}
    </div>
  );
}

function OutlineRow({
  selected,
  onClick,
  title,
  detail,
  number,
  menu,
  indent = false,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  detail: string;
  number?: string | number;
  menu?: React.ReactNode;
  indent?: boolean;
}) {
  return (
    <li className={`flex items-stretch ${selected ? "bg-bg" : ""}`}>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={onClick}
        className={`hover:bg-bg flex min-h-11 min-w-0 grow items-center gap-2 py-2 pr-1 text-left ${indent ? "pl-8" : "pl-3"} ${selected ? "border-primary border-l-4" : ""}`}
      >
        {number !== undefined && (
          <span className="text-text-muted w-6 shrink-0 text-sm tabular-nums">{number}</span>
        )}
        <span className="flex min-w-0 grow flex-col">
          <span className="truncate font-semibold">{title}</span>
          <span className="text-text-muted truncate text-sm">{detail}</span>
        </span>
        <ChevronRight aria-hidden className="text-text-muted size-4 shrink-0 lg:hidden" />
      </button>
      {menu && <div className="border-border flex items-center border-l px-1">{menu}</div>}
    </li>
  );
}

function stepTitle(s: Step): string {
  return s.kind === "exercise" ? exercise(s.exerciseId).name : STEP_NAME[s.kind];
}

function stepDetail(s: Step): string {
  if (s.kind === "exercise") {
    const ex = exercise(s.exerciseId);
    const warm = s.sets.filter((set) => set.warmUp).length;
    const lines = setsSummary(
      ex,
      s.sets.filter((set) => !set.warmUp),
    );
    return [warm ? `${warm} warm-up` : "", ...lines].filter(Boolean).join(" · ");
  }
  if (s.kind === "note") return s.note || "Empty note";
  if (s.kind === "series")
    return `${s.rounds} rounds${s.recovery ? ` · recovery ${durationText(s.recovery)}` : ""}`;
  return durationText(s.duration) + (s.note ? ` · ${s.note}` : "");
}

function OutlineStep({
  routine,
  step,
  number,
  open,
  choose,
  set,
}: {
  routine: Routine;
  step: Step;
  number: number;
  open: string | null;
  choose: (id: string) => void;
  set: (r: Routine) => void;
}) {
  const menu = (
    <ActionMenu label={t(`Actions for step ${number}`)} items={stepMenu(routine, step.id, set)} />
  );
  if (step.kind !== "series")
    return (
      <OutlineRow
        selected={open === step.id}
        onClick={() => choose(step.id)}
        title={stepTitle(step)}
        detail={stepDetail(step)}
        number={number}
        menu={menu}
      />
    );
  return (
    <>
      <OutlineRow
        selected={open === step.id}
        onClick={() => choose(step.id)}
        title={`Series · ${step.rounds} rounds`}
        detail={
          step.recovery
            ? `Recovery ${durationText(step.recovery)} between rounds`
            : "No recovery between rounds"
        }
        number={number}
        menu={menu}
      />
      <li className="border-primary ml-4 border-l-4">
        <ul className="divide-border divide-y">
          {step.steps.map((m, i) => (
            <OutlineRow
              key={m.id}
              indent
              selected={open === m.id}
              onClick={() => choose(m.id)}
              title={stepTitle(m)}
              detail={
                m.kind === "exercise"
                  ? setText(exercise(m.exerciseId), m.sets[0] as SetP)
                  : stepDetail(m)
              }
              number={`${number}${String.fromCharCode(97 + i)}`}
              menu={
                <ActionMenu
                  label={t(`Actions for step ${number}${String.fromCharCode(97 + i)}`)}
                  items={stepMenu(routine, m.id, set)}
                />
              }
            />
          ))}
          {step.steps.length === 0 && (
            <li className="text-text-muted py-2 pl-8 text-sm">Empty series</li>
          )}
        </ul>
      </li>
    </>
  );
}

function StepPane({
  routine,
  step,
  set,
  onAdd,
  choose,
}: {
  routine: Routine;
  step: Step;
  set: (r: Routine) => void;
  onAdd: (kind: (typeof ADD_KINDS)[number]["kind"], series?: string) => void;
  choose: (id: string) => void;
}) {
  const change = <S extends Step>(next: S) => set(updateStep<S>(routine, step.id, () => next));
  const series = seriesOf(routine, step.id);
  const menu = (
    <ActionMenu
      label={t(`Actions for ${stepTitle(step)}`)}
      items={stepMenu(routine, step.id, set)}
    />
  );
  const head = (
    <div className="flex items-start gap-2">
      <div className="flex grow flex-col">
        {series && (
          <button
            type="button"
            onClick={() => choose(series.id)}
            className="text-text-muted self-start text-sm hover:underline"
          >
            In a series · {series.rounds} rounds
          </button>
        )}
        <h3 className="text-xl">{stepTitle(step)}</h3>
        {step.kind === "exercise" && <ExerciseIndications ex={exercise(step.exerciseId)} />}
      </div>
      {menu}
    </div>
  );
  if (step.kind === "exercise") {
    const ex = exercise(step.exerciseId);
    return (
      <div className="flex flex-col gap-4">
        {head}
        {series ? (
          <>
            <p className="text-text-muted text-sm">The same in every round.</p>
            <FieldRow
              ex={ex}
              set={step.sets[0] as SetP}
              name={ex.name}
              onChange={(patch) =>
                change<ExerciseStep>(updateSet(step, (step.sets[0] as SetP).id, patch))
              }
            />
          </>
        ) : (
          <SetsEditor step={step} onChange={(s) => change<ExerciseStep>(s)} />
        )}
        {!series && step.sets.length > 1 && (
          <RecoveryField
            between="sets"
            value={step.recovery}
            onChange={(recovery) => change<ExerciseStep>({ ...step, recovery })}
          />
        )}
        <StepNote value={step.note} onChange={(note) => change<ExerciseStep>({ ...step, note })} />
      </div>
    );
  }
  if (step.kind === "series")
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2">
          <h3 className="flex grow items-center gap-2 text-xl">
            <Repeat aria-hidden className="size-5" /> Series
          </h3>
          {menu}
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Rounds</span>
          <input
            type="number"
            min={1}
            value={step.rounds}
            onChange={(event) =>
              change<SeriesStep>({ ...step, rounds: Math.max(1, Number(event.target.value) || 1) })
            }
            className="border-border-strong bg-surface min-h-11 w-20 rounded-lg border px-2"
          />
        </label>
        <div className="flex flex-col gap-1">
          <span className="font-semibold">Each round</span>
          {step.steps.length === 0 ? (
            <p className="text-text-muted text-sm">Add the exercises each round repeats.</p>
          ) : (
            <ol className="list-inside list-decimal">
              {step.steps.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="text-primary min-h-11 hover:underline"
                    onClick={() => choose(m.id)}
                  >
                    {stepTitle(m)}
                  </button>{" "}
                  <span className="text-text-muted text-sm">
                    {m.kind === "exercise"
                      ? setText(exercise(m.exerciseId), m.sets[0] as SetP)
                      : stepDetail(m)}
                  </span>
                </li>
              ))}
            </ol>
          )}
          <AddStepChoices
            kinds={MEMBER_KINDS}
            label="Add to series"
            onChoose={(kind) => onAdd(kind, step.id)}
          />
        </div>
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
      </div>
    );
  if (step.kind === "note")
    return (
      <div className="flex flex-col gap-4">
        {head}
        <NoteStepField step={step} onChange={change} />
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      {head}
      <DurationField
        label="Duration"
        value={step.duration}
        onChange={(duration) => change({ ...step, duration })}
      />
      <StepNote value={step.note} onChange={(note) => change({ ...step, note })} />
    </div>
  );
}

/** A set's fields side by side, each labelled above. */
function FieldRow({
  ex,
  set,
  name,
  onChange,
}: {
  ex: Exercise;
  set: SetP;
  name: string;
  onChange: (patch: Partial<SetP>) => void;
}) {
  const fields = FIELD_ORDER.filter((f) => ex.fields.includes(f));
  return (
    <div className="flex flex-wrap items-start gap-3">
      {fields.map((f) => (
        <TargetField
          key={f}
          field={f}
          visibleLabel={FIELD_SHORT[f]}
          label={`${FIELD_NAME[f]}, ${name}`}
          target={set.targets[f]}
          unit={unitFor(f)}
          onChange={(target) => onChange(setTarget(set, f, target))}
        />
      ))}
    </div>
  );
}

const same = (a: SetP, b: SetP) =>
  JSON.stringify(a.targets) === JSON.stringify(b.targets) && a.note === b.note;

/**
 * Warm-up sets listed one by one; working sets as "N sets, every set the same" until the user
 * chooses to vary them, then one row each.
 */
function SetsEditor({
  step,
  onChange,
}: {
  step: ExerciseStep;
  onChange: (s: ExerciseStep) => void;
}) {
  const ex = exercise(step.exerciseId);
  const warm = step.sets.filter((s) => s.warmUp);
  const work = step.sets.filter((s) => !s.warmUp);
  const uniform = work.length > 0 && work.every((s) => same(s, work[0] as SetP));
  const [varied, setVaried] = useState(!uniform);
  const hints = [perSideHint(ex), loadHint(ex)].filter(Boolean);
  const withSets = (w: SetP[], k: SetP[]) => onChange({ ...step, sets: [...w, ...k] });
  return (
    <div className="flex flex-col gap-4">
      {hints.length > 0 && <p className="text-text-muted text-sm">{hints.join(" ")}</p>}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">Warm-up sets</legend>
        {warm.map((s, i) => (
          <div key={s.id} className="flex items-end gap-2">
            <span className="text-text-muted w-6 pb-3 text-sm">{i + 1}</span>
            <FieldRow
              ex={ex}
              set={s}
              name={`warm-up set ${i + 1}`}
              onChange={(patch) => onChange(updateSet(step, s.id, patch))}
            />
            <Button
              variant="link"
              className="text-text-muted"
              onClick={() =>
                withSets(
                  warm.filter((w) => w.id !== s.id),
                  work,
                )
              }
            >
              Remove
            </Button>
          </div>
        ))}
        <AddLink
          onClick={() =>
            withSets([...warm, { id: newId(), warmUp: true, targets: {}, note: "" }], work)
          }
        >
          Add a warm-up set
        </AddLink>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">Working sets</legend>
        {!varied ? (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Sets</span>
                <input
                  type="number"
                  min={1}
                  value={work.length}
                  onChange={(event) => {
                    const n = Math.max(1, Number(event.target.value) || 1);
                    const first = work[0] ?? { id: newId(), warmUp: false, targets: {}, note: "" };
                    withSets(
                      warm,
                      Array.from({ length: n }, (_, i) => work[i] ?? { ...first, id: newId() }),
                    );
                  }}
                  className="border-border-strong bg-surface min-h-11 w-20 rounded-lg border px-2"
                />
              </label>
              <span aria-hidden className="pb-3">
                ×
              </span>
              {work[0] && (
                <FieldRow
                  ex={ex}
                  set={work[0]}
                  name="every working set"
                  onChange={(patch) =>
                    withSets(
                      warm,
                      work.map((s) => ({ ...s, ...patch })),
                    )
                  }
                />
              )}
            </div>
            <Button variant="link" className="self-start" onClick={() => setVaried(true)}>
              Vary by set
            </Button>
          </>
        ) : (
          <>
            {work.map((s, i) => (
              <div key={s.id} className="flex items-end gap-2">
                <span className="text-text-muted w-6 pb-3 text-sm">{i + 1}</span>
                <FieldRow
                  ex={ex}
                  set={s}
                  name={`set ${i + 1}`}
                  onChange={(patch) => onChange(updateSet(step, s.id, patch))}
                />
                {work.length > 1 && (
                  <Button
                    variant="link"
                    className="text-text-muted"
                    onClick={() =>
                      withSets(
                        warm,
                        work.filter((w) => w.id !== s.id),
                      )
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <div className="flex gap-4">
              <AddLink
                onClick={() => withSets(warm, [...work, { ...(work.at(-1) as SetP), id: newId() }])}
              >
                Add a set
              </AddLink>
              <Button
                variant="link"
                onClick={() => {
                  withSets(
                    warm,
                    work.map((s) => ({ ...(work[0] as SetP), id: s.id })),
                  );
                  setVaried(false);
                }}
              >
                Make every set like set 1
              </Button>
            </div>
          </>
        )}
      </fieldset>
    </div>
  );
}
