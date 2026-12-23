/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant D, "Readable list, edited in place": the routine's name is the page's
// editable heading, its details one compact line, and its steps one list that reads as the
// prescription. A row opens its editor in place; the rest of the routine stays in view. Saved
// with Core's save bar and unsaved-changes guard. Exercises come from a panel beside the list.
import {
  BackLink,
  Button,
  SaveBar,
  Select,
  UnsavedChangesGuard,
  useTaskOrigin,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { type Level, readiness, type Routine } from "./data.ts";
import { Quiet } from "./d-editors.tsx";
import { ExercisePanel } from "./d-picker.tsx";
import { StepList } from "./d-steps.tsx";
import type { EditorProps } from "./editor.tsx";
import { addExercises, addStep, newStep, usePrototypeState } from "./shared.tsx";
import { t } from "./text.tsx";

export function VariantD({ initial, isNew }: EditorProps) {
  const { save } = usePrototypeState();
  const back = useTaskOrigin({ to: "/training/routines", label: t("Routines") });
  const [saved, setSaved] = useState(initial);
  const [routine, set] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [picking, setPicking] = useState<{ series?: string } | null>(null);
  const dirty = JSON.stringify(routine) !== JSON.stringify(saved);
  const add = (kind: "warmup" | "cooldown" | "rest" | "note" | "series", series?: string) => {
    const s = newStep(kind);
    set(addStep(routine, s, series));
    setOpen(s.id);
  };
  return (
    <div className="flex items-start gap-6">
      <form
        className="flex max-w-3xl min-w-0 grow flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (routine.name.trim() === "") {
            setNameError(true);
            return;
          }
          save(routine);
          setSaved(routine);
          setConfirmed(true);
        }}
      >
        <BackLink back={back} />
        <h2 className="sr-only">{isNew ? "New routine" : "Edit routine"}</h2>
        <Details
          routine={routine}
          patch={(p) => set({ ...routine, ...p })}
          nameError={nameError}
          autoFocus={isNew}
        />
        <section aria-label="Steps" className="border-border bg-surface rounded-lg border">
          {routine.steps.length === 0 ? (
            <p className="text-text-muted p-4">
              No steps yet. A routine can be saved like this, and is ready to use once it has an
              exercise.
            </p>
          ) : (
            <StepList
              routine={routine}
              set={set}
              open={open}
              setOpen={setOpen}
              onAddExercises={(series) => setPicking(series ? { series } : {})}
              onAddStep={(kind, series) => add(kind, series)}
            />
          )}
          <div className="border-border flex flex-wrap items-center gap-x-4 gap-y-2 border-t p-3">
            <Button variant="secondary" onClick={() => setPicking({})}>
              <Plus aria-hidden className="size-5" />
              Add exercises
            </Button>
            <OtherSteps onChoose={(kind) => add(kind)} />
          </div>
        </section>
        <div className="border-border sticky bottom-0 z-[5] rounded-lg border">
          <SaveBar
            dirty={dirty}
            saving={false}
            saved={confirmed ? t("Routine saved") : null}
            onDiscard={() => {
              set(saved);
              setConfirmed(false);
            }}
          />
        </div>
        <UnsavedChangesGuard dirty={dirty} page={t("this routine")} />
      </form>
      {picking && (
        <ExercisePanel
          intoSeries={picking.series !== undefined}
          onClose={() => setPicking(null)}
          onAdd={(exercises, how) => {
            const result = addExercises(routine, exercises, how, picking.series);
            set(result.routine);
            if (exercises.length === 1 || how === "series") setOpen(result.first);
            setPicking(null);
          }}
        />
      )}
    </div>
  );
}

/** The name as the heading, then level, description and the routine's note on one quiet line. */
function Details({
  routine,
  patch,
  nameError,
  autoFocus,
}: {
  routine: Routine;
  patch: (p: Partial<Routine>) => void;
  nameError: boolean;
  autoFocus: boolean;
}) {
  const [describing, setDescribing] = useState(routine.description !== "");
  const [noting, setNoting] = useState(routine.note !== "");
  const levelId = useId();
  const state = readiness(routine);
  return (
    <div className="flex flex-col gap-1">
      <textarea
        rows={1}
        aria-label="Routine name"
        aria-invalid={nameError && routine.name === "" ? true : undefined}
        autoFocus={autoFocus}
        placeholder="Name this routine"
        value={routine.name}
        onChange={(event) => patch({ name: event.target.value.replace(/\n/g, "") })}
        className={`text-text-strong placeholder:text-text-muted field-sizing-content min-h-11 w-full resize-none border-b border-dashed bg-transparent text-3xl font-bold focus:border-solid focus:outline-none ${nameError && routine.name === "" ? "border-error border-b-2" : "border-border-strong focus:border-primary"}`}
      />
      {nameError && routine.name === "" && (
        <p className="text-error text-sm font-semibold">Give the routine a name to save it.</p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 text-sm">
        <span className="flex items-center gap-2">
          <label htmlFor={levelId} className="text-text-muted">
            Level
          </label>
          <Select
            id={levelId}
            value={routine.level}
            onChange={(event) => patch({ level: event.target.value as Level })}
            className="text-sm"
          >
            <option value="">Not specified</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </Select>
        </span>
        {!describing && <Quiet onClick={() => setDescribing(true)}>+ Description</Quiet>}
        {!noting && <Quiet onClick={() => setNoting(true)}>+ Note for the routine</Quiet>}
      </div>
      {describing && (
        <textarea
          aria-label="Description"
          placeholder="What it is and why"
          autoFocus={routine.description === ""}
          rows={1}
          value={routine.description}
          onChange={(event) => patch({ description: event.target.value })}
          className="hover:border-border-strong focus:border-primary -mx-3 field-sizing-content min-h-11 resize-none rounded-lg border border-transparent bg-transparent px-3 py-2"
        />
      )}
      {noting && (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold">Note for the routine</span>
          <textarea
            autoFocus={routine.note === ""}
            rows={1}
            value={routine.note}
            onChange={(event) => patch({ note: event.target.value })}
            className="hover:border-border-strong focus:border-primary -mx-3 field-sizing-content min-h-11 resize-none rounded-lg border border-transparent bg-transparent px-3 py-2 text-base"
          />
        </label>
      )}
      {!state.ready && routine.steps.length > 0 && (
        <p className="text-text-muted text-sm">
          Not ready to use yet: {state.reason.charAt(0).toLowerCase() + state.reason.slice(1)}
        </p>
      )}
    </div>
  );
}

function OtherSteps({
  onChoose,
}: {
  onChoose: (kind: "warmup" | "cooldown" | "rest" | "note" | "series") => void;
}) {
  const [open, setOpen] = useState(false);
  if (!open) return <Quiet onClick={() => setOpen(true)}>+ Other step</Quiet>;
  const kinds = [
    ["warmup", "Warm-up"],
    ["rest", "Rest"],
    ["note", "Note"],
    ["series", "Series"],
    ["cooldown", "Cooldown"],
  ] as const;
  return (
    <span role="group" aria-label="Add a step" className="flex flex-wrap items-center gap-x-3">
      {kinds.map(([kind, label], i) => (
        <button
          key={kind}
          type="button"
          autoFocus={i === 0}
          onClick={() => {
            setOpen(false);
            onChoose(kind);
          }}
          className="text-primary min-h-11 text-sm font-semibold hover:underline"
        >
          + {label}
        </button>
      ))}
      <button
        type="button"
        className="text-text-muted min-h-11 text-sm"
        onClick={() => setOpen(false)}
      >
        Cancel
      </button>
    </span>
  );
}
