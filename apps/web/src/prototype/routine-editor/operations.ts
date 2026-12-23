/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295). Pure edit operations on a routine, by step id.
import type { ActionMenuItem } from "@wellkin/core/web";
import {
  type Exercise,
  type ExerciseStep,
  type MemberStep,
  newId,
  type Routine,
  type SeriesStep,
  type SetP,
  type Step,
  type Field,
  type Target,
} from "./data.ts";
import { t } from "./text.tsx";

// ---------- edit operations: pure, by step id, inside a series or at the top

type Container = { steps: Step[] | MemberStep[]; series: SeriesStep | null };

function locate(routine: Routine, id: string): { container: Container; index: number } | null {
  const top = routine.steps.findIndex((s) => s.id === id);
  if (top >= 0) return { container: { steps: routine.steps, series: null }, index: top };
  for (const s of routine.steps) {
    if (s.kind !== "series") continue;
    const i = s.steps.findIndex((m) => m.id === id);
    if (i >= 0) return { container: { steps: s.steps, series: s }, index: i };
  }
  return null;
}

function mapSteps(
  routine: Routine,
  fn: (steps: Step[], series: SeriesStep | null) => Step[],
): Routine {
  const top = fn(routine.steps, null);
  return {
    ...routine,
    steps: top.map((s) =>
      s.kind === "series" ? { ...s, steps: fn(s.steps, s) as MemberStep[] } : s,
    ),
  };
}

export function findStep(routine: Routine, id: string): Step | null {
  const at = locate(routine, id);
  return at ? (at.container.steps[at.index] as Step) : null;
}

export function seriesOf(routine: Routine, id: string): SeriesStep | null {
  return locate(routine, id)?.container.series ?? null;
}

export function updateStep<S extends Step>(
  routine: Routine,
  id: string,
  fn: (step: S) => S,
): Routine {
  return mapSteps(routine, (steps) => steps.map((s) => (s.id === id ? fn(s as S) : s)));
}

export function removeStep(routine: Routine, id: string): Routine {
  return mapSteps(routine, (steps) => steps.filter((s) => s.id !== id));
}

export function moveStep(routine: Routine, id: string, by: -1 | 1): Routine {
  return mapSteps(routine, (steps) => {
    const i = steps.findIndex((s) => s.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= steps.length) return steps;
    const next = [...steps];
    [next[i], next[j]] = [next[j] as Step, next[i] as Step];
    return next;
  });
}

const cloneStep = <S extends Step>(s: S): S => {
  const copy = structuredClone(s);
  copy.id = newId();
  if (copy.kind === "exercise") copy.sets = copy.sets.map((set) => ({ ...set, id: newId() }));
  if (copy.kind === "series") copy.steps = copy.steps.map((m) => cloneStep(m));
  return copy;
};

export function duplicateStep(routine: Routine, id: string): Routine {
  return mapSteps(routine, (steps) =>
    steps.flatMap((s) => (s.id === id ? [s, cloneStep(s)] : [s])),
  );
}

/** Appends at the end, or at the end of a series. */
export function addStep(routine: Routine, step: Step, seriesId?: string): Routine {
  if (!seriesId) return { ...routine, steps: [...routine.steps, step] };
  return updateStep<SeriesStep>(routine, seriesId, (s) => ({
    ...s,
    steps: [...s.steps, asMember(step as MemberStep)],
  }));
}

/** A member is one prescription: one set, no recovery of its own. */
function asMember(step: MemberStep): MemberStep {
  if (step.kind !== "exercise") return step;
  const first = step.sets.find((s) => !s.warmUp) ?? step.sets[0];
  return { ...step, sets: [{ ...(first as SetP), warmUp: false }], recovery: null };
}

export function moveIntoSeries(routine: Routine, id: string, which: "above" | "below"): Routine {
  const i = routine.steps.findIndex((s) => s.id === id);
  const target = routine.steps[which === "above" ? i - 1 : i + 1];
  const moving = routine.steps[i];
  if (!target || target.kind !== "series" || !moving || moving.kind === "series") return routine;
  if (moving.kind === "warmup" || moving.kind === "cooldown") return routine;
  const member = asMember(moving as MemberStep);
  const steps = routine.steps
    .map((s) =>
      s.id === target.id
        ? {
            ...target,
            steps: which === "above" ? [...target.steps, member] : [member, ...target.steps],
          }
        : s,
    )
    .filter((s) => s.id !== id);
  return { ...routine, steps };
}

export function moveOutOfSeries(routine: Routine, id: string): Routine {
  const series = seriesOf(routine, id);
  const member = series?.steps.find((m) => m.id === id);
  if (!series || !member) return routine;
  const steps = routine.steps.flatMap((s) =>
    s.id === series.id
      ? [{ ...series, steps: series.steps.filter((m) => m.id !== id) }, member]
      : [s],
  );
  return { ...routine, steps };
}

/** Make a series from this step: it becomes the first member of a new 2-round series. */
export function wrapInSeries(routine: Routine, id: string): Routine {
  const moving = findStep(routine, id);
  if (!moving || moving.kind === "series" || moving.kind === "warmup" || moving.kind === "cooldown")
    return routine;
  const series: SeriesStep = {
    kind: "series",
    id: newId(),
    rounds: 2,
    steps: [asMember(moving as MemberStep)],
    recovery: null,
    recoveryNote: "",
    note: "",
  };
  return { ...routine, steps: routine.steps.map((s) => (s.id === id ? series : s)) };
}

/** The menu every step carries: reorder, series membership, duplicate, remove. */
export function stepMenu(
  routine: Routine,
  id: string,
  apply: (next: Routine) => void,
): ActionMenuItem[] {
  const at = locate(routine, id);
  if (!at) return [];
  const { container, index } = at;
  const s = container.steps[index] as Step;
  const items: ActionMenuItem[] = [];
  if (index > 0)
    items.push({ label: t("Move up"), onSelect: () => apply(moveStep(routine, id, -1)) });
  if (index < container.steps.length - 1)
    items.push({ label: t("Move down"), onSelect: () => apply(moveStep(routine, id, 1)) });
  const canJoin = s.kind === "exercise" || s.kind === "rest" || s.kind === "note";
  if (container.series) {
    items.push({
      label: t("Move out of series"),
      onSelect: () => apply(moveOutOfSeries(routine, id)),
    });
  } else if (canJoin) {
    if (routine.steps[index - 1]?.kind === "series")
      items.push({
        label: t("Move into series above"),
        onSelect: () => apply(moveIntoSeries(routine, id, "above")),
      });
    if (routine.steps[index + 1]?.kind === "series")
      items.push({
        label: t("Move into series below"),
        onSelect: () => apply(moveIntoSeries(routine, id, "below")),
      });
    if (s.kind === "exercise")
      items.push({
        label: t("Repeat as a series"),
        onSelect: () => apply(wrapInSeries(routine, id)),
      });
  }
  items.push({ label: t("Duplicate"), onSelect: () => apply(duplicateStep(routine, id)) });
  items.push({
    label: t("Remove"),
    destructive: true,
    onSelect: () => apply(removeStep(routine, id)),
  });
  return items;
}

// ---------- making steps

export function newExerciseStep(ex: Exercise): ExerciseStep {
  return {
    kind: "exercise",
    id: newId(),
    exerciseId: ex.id,
    sets: [{ id: newId(), warmUp: false, targets: {}, note: "" }],
    recovery: null,
    recoveryNote: "",
    note: "",
  };
}

export type AddKind = "exercise" | "series" | "warmup" | "cooldown" | "rest" | "note";
export const ADD_KINDS: readonly { kind: AddKind; label: string }[] = [
  { kind: "exercise", label: "Exercise" },
  { kind: "series", label: "Series" },
  { kind: "warmup", label: "Warm-up" },
  { kind: "cooldown", label: "Cooldown" },
  { kind: "rest", label: "Rest" },
  { kind: "note", label: "Note" },
];
export const MEMBER_KINDS = ADD_KINDS.filter((k) => ["exercise", "rest", "note"].includes(k.kind));

export function newStep(kind: Exclude<AddKind, "exercise">): Step {
  const id = newId();
  if (kind === "series")
    return { kind, id, rounds: 2, steps: [], recovery: null, recoveryNote: "", note: "" };
  if (kind === "note") return { kind, id, note: "" };
  return { kind, id, duration: null, note: "" };
}

export function addSet(step: ExerciseStep): ExerciseStep {
  const last = step.sets.at(-1);
  return {
    ...step,
    sets: [
      ...step.sets,
      {
        id: newId(),
        warmUp: false,
        targets: last && !last.warmUp ? { ...last.targets } : {},
        note: "",
      },
    ],
  };
}

export function updateSet(step: ExerciseStep, setId: string, patch: Partial<SetP>): ExerciseStep {
  return { ...step, sets: step.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) };
}

export function setTarget(set: SetP, field: Field, target: Target | null): Partial<SetP> {
  const targets = { ...set.targets };
  if (target) targets[field] = target;
  else delete targets[field];
  return { targets };
}

/** Drag and drop: take the step from wherever it is and put it beside another, series or not. */
export function moveTo(
  routine: Routine,
  id: string,
  targetId: string,
  place: "before" | "after",
): Routine {
  if (id === targetId) return routine;
  const moving = findStep(routine, id);
  if (!moving) return routine;
  const into = seriesOf(routine, targetId);
  if (into && (moving.kind === "series" || moving.kind === "warmup" || moving.kind === "cooldown"))
    return routine;
  const item = into ? asMember(moving as MemberStep) : moving;
  return mapSteps(removeStep(routine, id), (steps) =>
    steps.flatMap((s) => (s.id === targetId ? (place === "before" ? [item, s] : [s, item]) : [s])),
  );
}

/** Several exercises at once, each its own step, or together as a new series. */
export function addExercises(
  routine: Routine,
  exercises: readonly Exercise[],
  how: "steps" | "series",
  seriesId?: string,
): { routine: Routine; first: string | null } {
  const steps = exercises.map((ex) => newExerciseStep(ex));
  if (how === "series" && !seriesId) {
    const series: SeriesStep = {
      kind: "series",
      id: newId(),
      rounds: 3,
      steps,
      recovery: null,
      recoveryNote: "",
      note: "",
    };
    return { routine: { ...routine, steps: [...routine.steps, series] }, first: series.id };
  }
  let next = routine;
  for (const s of steps) next = addStep(next, s, seriesId);
  return { routine: next, first: steps[0]?.id ?? null };
}
