/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E, "Composition workspace" (round 3): the reviewed design refined. The
// routine on the left: name and level, then its steps; series as dark blocks, exercises as white
// cards, supporting steps as light rows. The exercise library on the right as a toolbox (a sheet
// when narrower), adding where the routine says. Saved as a whole with Core's save bar.
import { Breadcrumb, Button, SaveBar, Sheet, UnsavedChangesGuard } from "@wellkin/core/web";
import { CircleCheck, Plus } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { type Exercise, exercise, type Level, type Routine, readiness, type Step } from "./data.ts";
import { prescribedDuration } from "./e-data.ts";
import { Quiet, QuietText } from "./e-inputs.tsx";
import { Library } from "./e-library.tsx";
import { StepsE } from "./e-steps.tsx";
import type { EditorProps } from "./editor.tsx";
import { addStep, findStep, newExerciseStep, newStep, usePrototypeState } from "./shared.tsx";
import { t } from "./text.tsx";

const WIDE = "(min-width: 80rem)";
const useWide = () =>
  useSyncExternalStore(
    (on) => {
      const q = matchMedia(WIDE);
      q.addEventListener("change", on);
      return () => q.removeEventListener("change", on);
    },
    () => matchMedia(WIDE).matches,
  );

export const numbering = (r: Routine) => {
  const map = new Map<string, number>();
  let n = 0;
  for (const s of r.steps) if (s.kind === "exercise" || s.kind === "series") map.set(s.id, ++n);
  return map;
};

export function VariantE({ initial, isNew }: EditorProps) {
  const { save } = usePrototypeState();
  const wide = useWide();
  const [saved, setSaved] = useState(initial);
  const [routine, set] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [destination, setDestination] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [describing, setDescribing] = useState(initial.description !== "");
  const [noting, setNoting] = useState(initial.note !== "");
  const dirty = JSON.stringify(routine) !== JSON.stringify(saved);
  const numbers = numbering(routine);
  const where = destination ? `series ${numbers.get(destination)}` : "the end of the routine";

  useEffect(() => {
    if (destination && !findStep(routine, destination)) {
      setDestination(null);
      setNotice(
        "The series you were adding to was removed. Exercises now go to the end of the routine.",
      );
    }
  }, [routine, destination]);
  useEffect(() => {
    if (!flash) return;
    const el = document.querySelector<HTMLElement>(`[data-step="${flash}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    el?.classList.add("bg-selected/50");
    const done = setTimeout(() => el?.classList.remove("bg-selected/50"), 1600);
    return () => clearTimeout(done);
  }, [flash]);

  const openLibrary = () => {
    if (wide)
      document
        .querySelector<HTMLInputElement>("#library input[type=search], #library input")
        ?.focus();
    else setSheet(true);
  };
  const addExercise = (ex: Exercise) => {
    const s = newExerciseStep(ex);
    set(addStep(routine, s, destination ?? undefined));
    setNotice(`${ex.name} added to ${where}.`);
    setFlash(s.id);
  };
  const addKind = (kind: "series" | "warmup" | "cooldown" | "rest" | "note") => {
    const s = newStep(kind);
    const next = addStep(routine, s);
    set(next);
    setFlash(s.id);
    if (kind === "series") {
      setDestination(s.id);
      setNotice(`Series ${numbering(next).get(s.id)} added. Exercises now go into it.`);
      openLibrary();
    }
  };
  const library = (
    <Library
      routine={routine}
      destination={where}
      inSeries={destination !== null}
      notice={notice}
      onAdd={addExercise}
      bare={!wide}
      onEndInstead={() => {
        setDestination(null);
        setNotice("");
      }}
    />
  );
  const state = readiness(routine);
  const emptySeries = routine.steps.find(
    (s) => s.kind === "series" && !s.steps.some((m) => m.kind === "exercise"),
  );
  const total = prescribedDuration(routine);

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <form
        noValidate
        className="flex min-w-0 flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (routine.name.trim() === "") {
            setNameError(true);
            document.querySelector<HTMLElement>("#routine-name")?.focus();
            return;
          }
          save(routine);
          setSaved(routine);
          setConfirmed(true);
        }}
      >
        <Breadcrumb
          label={t("Where this is")}
          trail={
            isNew
              ? [{ to: "/training/routines", name: "Routines" }]
              : [{ to: `/training/routines/${saved.id}`, name: saved.name || "Routine" }]
          }
          current={isNew ? "New routine" : "Edit routine"}
        />
        <h2 className="sr-only">{isNew ? "New routine" : "Edit routine"}</h2>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <label className="flex min-w-0 grow basis-72 flex-col">
            <span className="text-sm font-semibold">Name</span>
            <textarea
              id="routine-name"
              rows={1}
              autoFocus={isNew}
              value={routine.name}
              placeholder="Name this routine"
              aria-invalid={nameError && !routine.name ? true : undefined}
              onChange={(event) => set({ ...routine, name: event.target.value.replace(/\n/g, "") })}
              className={`text-text-strong placeholder:text-text-muted hover:border-text focus:border-primary field-sizing-content min-h-11 resize-none border-b bg-transparent py-1 text-3xl font-bold outline-none focus:border-b-2 sm:text-4xl ${nameError && !routine.name ? "border-error border-b-2" : "border-border-strong"}`}
            />
            {nameError && !routine.name && (
              <span className="text-error pt-1 text-sm">Give the routine a name to save it.</span>
            )}
          </label>
          <label className="flex flex-col">
            <span className="text-sm font-semibold">Level</span>
            <select
              value={routine.level}
              onChange={(event) => set({ ...routine, level: event.target.value as Level })}
              className="border-border-strong hover:border-text focus:border-primary min-h-11 border-b bg-transparent pr-2 text-lg outline-none focus:border-b-2"
            >
              <option value="">Not specified</option>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
        </div>
        {(describing || noting) && (
          <div className="flex flex-col">
            {describing && (
              <QuietText
                autoFocus={!initial.description}
                label="Description"
                placeholder="What the routine is for"
                value={routine.description}
                onChange={(description) => set({ ...routine, description })}
              />
            )}
            {noting && (
              <QuietText
                autoFocus={!initial.note}
                label="Note for the routine"
                placeholder="Guidance for the whole routine"
                value={routine.note}
                onChange={(note) => set({ ...routine, note })}
              />
            )}
          </div>
        )}
        {(!describing || !noting) && (
          <div className="-mt-3 flex gap-5">
            {!describing && <Quiet onClick={() => setDescribing(true)}>+ Add a description</Quiet>}
            {!noting && <Quiet onClick={() => setNoting(true)}>+ Add a note</Quiet>}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-4">
          <h3 className="text-text-strong text-xl">Steps</h3>
          {state.ready ? (
            <span className="text-text-muted flex items-center gap-1.5 text-sm">
              <CircleCheck aria-hidden className="size-4" /> Ready to use
            </span>
          ) : routine.name.trim() === "" ? (
            <span className="text-text-muted text-sm">Name it to make it ready to use.</span>
          ) : emptySeries ? (
            <span className="text-text-muted flex flex-wrap items-center gap-x-2 text-sm">
              Series {numbers.get(emptySeries.id)} has no exercises yet.
              <Quiet
                onClick={() => {
                  setDestination(emptySeries.id);
                  openLibrary();
                }}
              >
                Add to series {numbers.get(emptySeries.id)}
              </Quiet>
            </span>
          ) : (
            <span className="text-text-muted text-sm">
              {state.reason} You can save it as it is.
            </span>
          )}
        </div>
        {routine.steps.length === 0 ? (
          <p className="text-text-muted">
            No steps yet. Add exercises from the library, or a warm-up, series or other step. You
            can save it now and finish it later.
          </p>
        ) : (
          <StepsE
            routine={routine}
            set={set}
            numbers={numbers}
            destination={destination}
            onAddHere={(id) => {
              setDestination(id);
              setNotice("");
              openLibrary();
            }}
            onEndInstead={() => setDestination(null)}
          />
        )}
        <AddBar
          onExercise={() => {
            setDestination(null);
            setNotice("");
            openLibrary();
          }}
          onKind={addKind}
        />
        {total && (
          <p className="border-border flex justify-between border-t pt-3">
            <span className="text-text-muted">Prescribed duration</span>
            <span className="text-text-strong font-semibold">{total}</span>
          </p>
        )}
        <div className="border-border sticky bottom-0 z-[5] -mx-1 rounded-lg border">
          <SaveBar
            dirty={dirty}
            saving={false}
            saved={confirmed && !dirty ? t("Routine saved") : null}
            onDiscard={() => set(saved)}
          />
        </div>
        <UnsavedChangesGuard dirty={dirty} page={t("this routine")} />
      </form>
      {wide ? (
        <aside
          id="library"
          aria-label="Exercise library"
          className="bg-surface border-border sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border p-5"
        >
          {library}
        </aside>
      ) : (
        sheet && (
          <Sheet
            title="Exercise library"
            onClose={() => setSheet(false)}
            action={<Button onClick={() => setSheet(false)}>Done</Button>}
          >
            {library}
          </Sheet>
        )
      )}
    </div>
  );
}

const KINDS = [
  ["series", "Series"],
  ["warmup", "Warm-up"],
  ["cooldown", "Cooldown"],
  ["rest", "Rest"],
  ["note", "Note"],
] as const;

/** All step kinds in view from a tablet up; behind "Add a step" on a phone. */
function AddBar({
  onExercise,
  onKind,
}: {
  onExercise: () => void;
  onKind: (k: (typeof KINDS)[number][0]) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <Button variant="secondary" onClick={onExercise}>
        <Plus aria-hidden className="size-5" />
        Exercise
      </Button>
      <span className="hidden flex-wrap gap-x-5 md:flex">
        {KINDS.map(([kind, label]) => (
          <Quiet key={kind} onClick={() => onKind(kind)}>{`+ ${label}`}</Quiet>
        ))}
      </span>
      <span className="flex flex-wrap gap-x-5 md:hidden">
        {open ? (
          KINDS.map(([kind, label]) => (
            <Quiet
              key={kind}
              onClick={() => {
                setOpen(false);
                onKind(kind);
              }}
            >{`+ ${label}`}</Quiet>
          ))
        ) : (
          <Quiet onClick={() => setOpen(true)}>+ Add a step</Quiet>
        )}
      </span>
    </div>
  );
}

export const stepTitle = (s: Step) =>
  s.kind === "exercise" ? exercise(s.exerciseId).name : s.kind;
