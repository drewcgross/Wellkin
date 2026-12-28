/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). What every step needs: the editor, the screen width, the unit system, and
// the actions its menu offers.
import type { ActionMenuItem } from "@wellkin/core/web";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { Editor } from "./editor-state.ts";
import type { Units } from "./estimate.ts";
import { type Routine, type Step, newId } from "./model.ts";
import { duplicateStep, moveStep, removeStep, updateStep } from "./operations.ts";
import { t } from "./text.tsx";

/** wide: 768 up (table, rail, side-by-side series); narrow: phone; tight: 320. */
export type Width = "wide" | "narrow" | "tight";

const subscribe = (query: string) => (notify: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
export const useMedia = (query: string) =>
  useSyncExternalStore(subscribe(query), () => window.matchMedia(query).matches);

export function useWidth(): Width {
  const wide = useMedia("(min-width: 768px)");
  const tight = useMedia("(max-width: 359px)");
  return wide ? "wide" : tight ? "tight" : "narrow";
}

export interface EditorContextValue {
  editor: Editor;
  width: Width;
  units: Units;
  /** Opens the move-into dialog for an exercise step. */
  moveInto: (stepId: string) => void;
  /** Points the library at a place and opens it. */
  addFromLibrary: (destination: Editor["destination"]) => void;
}

export const EditorContext = createContext<EditorContextValue | null>(null);
export const useEditorContext = () => useContext(EditorContext)!;

export const item = (label: string, onSelect: () => void, destructive = false): ActionMenuItem => ({
  label: t(label),
  onSelect,
  destructive,
});

/** Move up, Move down: each only where the step can go. */
export function moveItems(routine: Routine, id: string, editor: Editor): ActionMenuItem[] {
  const at = routine.steps.findIndex((s) => s.id === id);
  return [
    ...(at > 0 ? [item("Move up", () => editor.structural((r) => moveStep(r, id, -1), id))] : []),
    ...(at < routine.steps.length - 1
      ? [item("Move down", () => editor.structural((r) => moveStep(r, id, 1), id))]
      : []),
  ];
}

/** The items every step's menu ends with. */
export function tailItems(
  id: string,
  ctx: EditorContextValue,
  removeLabel = "Remove",
): ActionMenuItem[] {
  const { editor } = ctx;
  return [
    item("Add exercise after", () => ctx.addFromLibrary({ kind: "after", id })),
    item("Duplicate", () => editor.structural((r) => duplicateStep(r, id))),
    item(removeLabel, () => editor.structural((r) => removeStep(r, id)), true),
  ];
}

/** Adds an empty note to a step, which its note field then shows. */
export const addNote = (editor: Editor, id: string) =>
  editor.edit((r) =>
    updateStep<Step & { note: string | null }>(r, id, (s) => ({ ...s, note: s.note ?? "" })),
  );

export { newId };
