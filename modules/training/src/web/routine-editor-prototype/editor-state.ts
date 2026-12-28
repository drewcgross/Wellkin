/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The editor's state: the draft against the saved routine, Undo, the save, and
// where the library adds. Persistence is stubbed: Save keeps the draft in memory.
import { useCallback, useState } from "react";
import type { Routine } from "./model.ts";
import type { Destination, Undoable } from "./operations.ts";

export type SaveState = "idle" | "saving" | "saved" | "failed" | "conflict";

export interface EditorUi {
  /** Exercise steps whose sets show as a table (customized and open), by step id. */
  open?: string[];
  /** The library shows: beside the editor when wide, as a sheet or a layer otherwise. */
  library?: boolean;
  destination?: Destination;
  /** Steps just added or moved, outlined until the next change. */
  highlight?: string | null;
  undo?: string | null;
  save?: SaveState;
  dirty?: boolean;
}

/** A board names a step by its id or by its exercise's id, since fixture step ids are generated. */
export const stepIds = (routine: Routine, names: readonly string[]) =>
  routine.steps.flatMap((s) => {
    if (s.kind === "series")
      return [
        ...(names.includes(s.id) ? [s.id] : []),
        ...s.members
          .filter((m) => names.includes(m.id) || names.includes(m.exercise.id))
          .map((m) => m.id),
      ];
    return names.includes(s.id) || (s.kind === "exercise" && names.includes(s.exercise.id))
      ? [s.id]
      : [];
  });

export function useEditor(initial: Routine, ui: EditorUi = {}) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  // A board drawn "unsaved" starts from a changed draft.
  const [forcedDirty, setForcedDirty] = useState(ui.dirty ?? false);
  const [undo, setUndo] = useState<{ message: string; before: Routine } | null>(
    ui.undo ? { message: ui.undo, before: initial } : null,
  );
  const [save, setSave] = useState<SaveState>(ui.save ?? "idle");
  const [open, setOpen] = useState<string[]>(() => stepIds(initial, ui.open ?? []));
  const [highlight, setHighlight] = useState<string | null>(() =>
    ui.highlight ? (stepIds(initial, [ui.highlight])[0] ?? ui.highlight) : null,
  );
  const [library, setLibrary] = useState(ui.library ?? false);
  const [destination, setDestination] = useState<Destination>(ui.destination ?? { kind: "end" });

  const dirty = forcedDirty || draft !== saved;

  /** An edit Undo doesn't cover: typing, choosing. Ends Undo. */
  const edit = useCallback((next: Routine | ((r: Routine) => Routine)) => {
    setDraft((r) => (typeof next === "function" ? next(r) : next));
    setUndo(null);
    setHighlight(null);
    setSave((s) => (s === "saved" ? "idle" : s));
  }, []);

  /** An edit Undo covers: a step or exercise added, removed or moved. */
  const structural = useCallback(
    (make: (r: Routine) => Undoable & { id?: string }, highlightId?: string) => {
      setDraft((r) => {
        const result = make(r);
        if (result.routine === r) return r;
        setUndo({ message: result.message, before: r });
        setHighlight(highlightId ?? result.id ?? null);
        return result.routine;
      });
      setSave((s) => (s === "saved" ? "idle" : s));
    },
    [],
  );

  const undoLast = () => {
    if (!undo) return;
    setDraft(undo.before);
    setUndo(null);
    setHighlight(null);
  };

  const saveNow = () => {
    setSave("saving");
    setUndo(null);
    window.setTimeout(() => {
      setSaved(draft);
      setForcedDirty(false);
      setSave("saved");
    }, 600);
  };

  const discard = () => {
    setDraft(saved);
    setForcedDirty(false);
    setUndo(null);
    setHighlight(null);
    setSave("idle");
  };

  const toggleOpen = (id: string, value?: boolean) =>
    setOpen((ids) =>
      (value ?? !ids.includes(id)) ? [...new Set([...ids, id])] : ids.filter((x) => x !== id),
    );

  return {
    draft,
    dirty,
    edit,
    structural,
    undo: undo?.message ?? null,
    undoLast,
    save,
    saveNow,
    discard,
    open,
    toggleOpen,
    highlight,
    library,
    setLibrary,
    destination,
    setDestination,
  };
}

export type Editor = ReturnType<typeof useEditor>;
