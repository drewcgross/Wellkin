/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's step list: each step in its own presentation, with a menu that
// moves (so supporting steps reorder too, and a series moves whole), duplicates and removes.
import type { ActionMenuItem } from "@wellkin/core/web";
import { useState } from "react";
import type { ExerciseStep, NoteStep, Routine, SeriesStep, Step, TimedStep } from "./data.ts";
import { ExerciseCard } from "./e-exercise.tsx";
import { SeriesBlock } from "./e-series.tsx";
import { SupportRow } from "./e-support.tsx";
import { addStep, newStep, stepMenu, updateStep } from "./shared.tsx";
import { t } from "./text.tsx";

export interface StepsProps {
  routine: Routine;
  set: (r: Routine) => void;
  numbers: Map<string, number>;
  destination: string | null;
  onAddHere: (seriesId: string) => void;
  onEndInstead: () => void;
}

export function StepsE({
  routine,
  set,
  numbers,
  destination,
  onAddHere,
  onEndInstead,
}: StepsProps) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [noting, setNoting] = useState<ReadonlySet<string>>(new Set());
  const toggle = (which: ReadonlySet<string>, id: string, on: boolean) =>
    on ? new Set([...which, id]) : new Set([...which].filter((x) => x !== id));
  const change =
    <S extends Step>(id: string) =>
    (next: S) =>
      set(updateStep<S>(routine, id, () => next));
  const menu = (s: Step, hasNote: boolean): readonly ActionMenuItem[] => [
    ...(hasNote || noting.has(s.id)
      ? []
      : [{ label: t("Add a note"), onSelect: () => setNoting(toggle(noting, s.id, true)) }]),
    ...stepMenu(routine, s.id, set),
  ];
  return (
    <ol className="flex flex-col gap-3">
      {routine.steps.map((s) => (
        <li key={s.id}>
          {s.kind === "series" ? (
            <SeriesBlock
              step={s}
              number={numbers.get(s.id) as number}
              onChange={change<SeriesStep>(s.id)}
              menu={menu(s, s.note !== "")}
              memberMenu={(id) => stepMenu(routine, id, set)}
              noting={noting.has(s.id)}
              isDestination={destination === s.id}
              onAddHere={() => onAddHere(s.id)}
              onEndInstead={onEndInstead}
              onAddMember={(kind) => set(addStep(routine, newStep(kind), s.id))}
            />
          ) : s.kind === "exercise" ? (
            <ExerciseCard
              step={s}
              number={numbers.get(s.id) as number}
              onChange={change<ExerciseStep>(s.id)}
              menu={menu(s, s.note !== "")}
              noting={noting.has(s.id)}
              open={open.has(s.id)}
              setOpen={(on) => setOpen(toggle(open, s.id, on))}
            />
          ) : (
            <SupportRow
              step={s}
              onChange={change<TimedStep | NoteStep>(s.id)}
              menu={s.kind === "note" ? stepMenu(routine, s.id, set) : menu(s, s.note !== "")}
              noting={noting.has(s.id)}
            />
          )}
        </li>
      ))}
    </ol>
  );
}
