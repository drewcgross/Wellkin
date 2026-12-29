/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). An exercise from the library, before adding it: a popover beside the panel
// when wide, a bottom sheet on a phone.
import { Button, Sheet } from "@wellkin/core/web";
import { Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { MuscleFigure } from "../muscle-figure.tsx";
import { muscleGroupOf } from "../../vocabulary/muscle-groups.ts";
import { useEditorContext } from "./context.tsx";
import type { LibraryExercise } from "./exercises.ts";
import { destinationName } from "./library.tsx";
import { addExercise } from "./operations.ts";

const names = (ids: readonly string[]) => {
  const list = ids.map((id) => muscleGroupOf(id)?.name ?? id);
  const text = new Intl.ListFormat("en", { type: "conjunction" }).format(list);
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

function Details({ exercise }: { exercise: LibraryExercise }) {
  const { primary, secondary } = exercise.muscles;
  const spoken = `Muscles worked: ${names(primary).toLowerCase()} first${secondary.length ? `, then ${names(secondary).toLowerCase()}` : ""}`;
  return (
    <div className="flex flex-col gap-5">
      {exercise.description && <p>{exercise.description}</p>}
      {primary.length + secondary.length > 0 && (
        <figure role="img" aria-label={spoken} className="flex flex-wrap items-start gap-5">
          <div className="flex gap-3">
            {(["front", "back"] as const).map((side) => (
              <div key={side} className="flex flex-col items-center gap-1">
                <MuscleFigure side={side} worked={exercise.muscles} />
                <span className="text-text-muted text-sm">
                  {side === "front" ? "Front" : "Back"}
                </span>
              </div>
            ))}
          </div>
          <dl className="flex flex-col gap-3">
            {(["primary", "secondary"] as const)
              .filter((k) => exercise.muscles[k].length > 0)
              .map((k) => (
                <div key={k}>
                  <dt className="flex items-center gap-2 font-bold">
                    <span
                      aria-hidden
                      className={`size-3.5 rounded-[3px] ${k === "primary" ? "bg-figure-primary" : "bg-figure-secondary"}`}
                    />
                    {k === "primary" ? "Primary" : "Secondary"}
                  </dt>
                  <dd className="ml-5.5">{names(exercise.muscles[k])}</dd>
                </div>
              ))}
          </dl>
        </figure>
      )}
      {exercise.equipment.length > 0 && (
        <div className="border-border border-t pt-4">
          <p className="text-text-muted text-sm">Equipment</p>
          <p className="font-semibold">{exercise.equipment.join(", ")}</p>
        </div>
      )}
    </div>
  );
}

export function ExercisePreview({
  exercise,
  onClose,
}: {
  exercise: LibraryExercise;
  onClose: () => void;
}) {
  const { editor, width } = useEditorContext();
  const where = destinationName(editor.draft, editor.destination);
  const label = editor.destination.kind === "end" ? "Add to end of routine" : `Add to ${where}`;
  const add = () => {
    editor.structural((r) => addExercise(r, exercise, editor.destination));
    onClose();
  };
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  if (width !== "wide")
    return (
      <Sheet
        title={exercise.name}
        placement="bottom"
        onClose={onClose}
        footer={
          <Button variant="primary" onClick={add}>
            <Plus aria-hidden className="size-5" />
            {label}
          </Button>
        }
      >
        {/* Focusable, so a keyboard can scroll the sheet: nothing else in it takes focus. */}
        <div tabIndex={0} aria-label={`About ${exercise.name}`} role="group">
          <Details exercise={exercise} />
        </div>
      </Sheet>
    );

  return (
    <div
      role="dialog"
      aria-labelledby="pv-h"
      className="bg-surface border-border absolute top-40 right-[calc(100%+1rem)] z-[6] w-[400px] rounded-xl border p-6 shadow-[0_16px_40px_color-mix(in_oklab,var(--color-text)_20%,transparent)]"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id="pv-h" ref={heading} className="font-heading text-text-strong text-2xl font-bold">
          {exercise.name}
        </h2>
        <Button variant="link" onClick={onClose}>
          <X aria-hidden className="size-5" />
          <span className="sr-only">Close {exercise.name}</span>
        </Button>
      </div>
      <div className="flex flex-col gap-5">
        <Details exercise={exercise} />
        <Button variant="secondary" onClick={add}>
          <Plus aria-hidden className="size-[18px]" />
          {label}
        </Button>
      </div>
    </div>
  );
}
