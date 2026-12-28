/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Move into a series: which series, or a new one.
import { Button, Dialog } from "@wellkin/core/web";
import { useState } from "react";
import { useEditorContext } from "./context.tsx";
import type { ExerciseStep, Series } from "./model.ts";
import { moveIntoSeries, seriesName } from "./operations.ts";

export function MoveIntoDialog({ stepId, onClose }: { stepId: string; onClose: () => void }) {
  const { editor } = useEditorContext();
  const routine = editor.draft;
  // A board names the step by its exercise's id.
  const step = routine.steps.find(
    (s): s is ExerciseStep =>
      s.kind === "exercise" && (s.id === stepId || s.exercise.id === stepId),
  );
  const all = routine.steps.filter((s): s is Series => s.kind === "series");
  const [choice, setChoice] = useState<string>(all[0]?.id ?? "new");
  if (!step) return null;
  const name = step.exercise.name;
  const options = [
    ...all.map((s) => ({
      id: s.id,
      title: seriesName(routine, s),
      detail: s.members.map((m) => m.exercise.name).join(", ") || "No exercises yet",
    })),
    { id: "new", title: "A new series", detail: `Starts a series with ${name} in it` },
  ];
  return (
    <Dialog title={`Move ${name} into a series`} onClose={onClose}>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-text-muted pb-2">
          Choose where {name} goes. It takes the series’ rounds.
        </legend>
        {options.map((o) => {
          const on = choice === o.id;
          return (
            <label
              key={o.id}
              className={`flex items-start gap-3 rounded-lg border p-3 ${on ? "border-primary bg-accent-surface" : "border-border"}`}
            >
              <input
                type="radio"
                name="into"
                checked={on}
                onChange={() => setChoice(o.id)}
                className="accent-primary mt-[3px] size-[18px]"
              />
              <span className="flex flex-col">
                <span className="font-semibold">{o.title}</span>
                <span className={`text-sm ${o.id === "new" ? "text-text-muted" : "text-text"}`}>
                  {o.detail}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            editor.structural((r) => moveIntoSeries(r, stepId, choice));
            onClose();
          }}
        >
          Move
        </Button>
      </div>
    </Dialog>
  );
}
