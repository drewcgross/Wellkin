/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295). The draft every variant edits: the routine as opened, the routine as it is
// now, the way back, and Save (into memory). Variants differ only in how they show the draft.
import { type FocusedTaskBack, toast, useLeaveTask, useTaskOrigin } from "@wellkin/core/web";
import { useState } from "react";
import type { Routine } from "./data.ts";
import { t, usePrototypeState } from "./shared.tsx";

export interface EditorProps {
  initial: Routine;
  isNew: boolean;
}

export function useRoutineDraft({ initial, isNew }: EditorProps) {
  const { save } = usePrototypeState();
  const leave = useLeaveTask();
  const back: FocusedTaskBack = useTaskOrigin({
    to: `/training/routines${isNew ? "" : `/${initial.id}`}`,
    label: t(isNew ? "Routines" : initial.name || "Routine"),
  });
  const [routine, setRoutine] = useState(initial);
  const [nameError, setNameError] = useState<string | null>(null);
  const dirty = JSON.stringify(routine) !== JSON.stringify(initial);
  const submit = () => {
    if (routine.name.trim() === "") {
      setNameError("Give the routine a name.");
      return;
    }
    setNameError(null);
    save(routine);
    toast.success(t("Routine saved"));
    leave(back);
  };
  return {
    routine,
    set: setRoutine,
    patch: (patch: Partial<Routine>) => setRoutine((r) => ({ ...r, ...patch })),
    dirty,
    back,
    submit,
    nameError,
    heading: t(isNew ? "New routine" : "Edit routine"),
  };
}
