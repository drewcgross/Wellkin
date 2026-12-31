import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, DelayedSpinner, Sheet, useText } from "@wellkin/core/web";
import { Plus, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { exerciseQuery, type ExerciseSummary } from "../../exercises-query.ts";
import { MusclesPanel } from "../../muscle-figure.tsx";
import { useRequirementText } from "../../requirement-text.ts";
import { useTrainingText } from "../../training-text.ts";
import { type Destination, fullAt } from "./step-operations.ts";
import { AddingTo } from "./adding-to.tsx";
import { useEditor } from "./editor-context.ts";
import { FullNote } from "./full-note.tsx";
import { usePlaceText } from "./use-place-text.ts";

export interface ExercisePreviewProps {
  exercise: ExerciseSummary;
  /** Where it is added. */
  destination: Destination;
  onAdd: () => void;
  onClose: () => void;
}

/**
 * An exercise of the library before it is added, in a sheet rising from the foot of the screen:
 * what it is, the muscles it works and its equipment, over the action that adds it.
 */
export function ExercisePreviewSheet({
  exercise,
  destination,
  onAdd,
  onClose,
}: ExercisePreviewProps) {
  return (
    <Sheet
      placement="bottom"
      title={exercise.name}
      onClose={onClose}
      footer={<AddFromPreview destination={destination} variant="primary" onAdd={onAdd} />}
    >
      <About exercise={exercise} />
    </Sheet>
  );
}

/**
 * The same beside the library, over the editor: not modal, so another exercise can be chosen while
 * it is open. As tall as its content where there is room, else its content scrolls. Rendered in
 * the library panel's own box, to its left.
 */
export function ExercisePreviewPopover({
  exercise,
  destination,
  onAdd,
  onClose,
}: ExercisePreviewProps) {
  const say = useTrainingText();
  const id = useId();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => close.current?.focus(), []);
  return (
    // The space above gives way first, so a tall preview still shows whole.
    <div className="pointer-events-none absolute inset-y-4 right-full z-10 me-4 flex w-100 flex-col before:block before:min-h-0 before:shrink-9999 before:basis-36 before:content-['']">
      <div
        role="dialog"
        aria-labelledby={`${id}-name`}
        className="bg-surface border-border pointer-events-auto flex min-h-0 flex-col rounded-xl border shadow-[0_16px_40px_color-mix(in_oklab,var(--wk-text)_20%,transparent)]"
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-2">
          <h2
            id={`${id}-name`}
            className="text-text-strong min-w-0 text-2xl font-bold [overflow-wrap:anywhere]"
          >
            {exercise.name}
          </h2>
          <Button
            ref={close}
            variant="link"
            className="shrink-0"
            aria-label={say({
              key: "modules.training.routines.editor.library.preview.close",
              values: { name: exercise.name },
            })}
            onClick={onClose}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
        <div className="min-h-0 overflow-y-auto px-6 py-2">
          <About exercise={exercise} />
        </div>
        <div className="shrink-0 px-6 pt-3 pb-6">
          <AddFromPreview destination={destination} variant="secondary" onAdd={onAdd} />
        </div>
      </div>
    </div>
  );
}

/** Adds the exercise, or replaces one with it, saying where: but for the end, that is a line of its own over the action. */
function AddFromPreview({
  destination,
  variant,
  onAdd,
}: {
  destination: Destination;
  variant: "primary" | "secondary";
  onAdd: () => void;
}) {
  const say = useTrainingText();
  const id = useId();
  const { isEnd, beside } = usePlaceText(destination);
  const full = fullAt(useEditor().draft, destination);
  return (
    <div className="flex w-full flex-col gap-2">
      {full !== null ? (
        <FullNote id={id} of={full} className="text-sm" />
      ) : (
        !isEnd && (
          <p id={id} className="text-sm [overflow-wrap:anywhere]">
            <AddingTo destination={destination} />
          </p>
        )
      )}
      <Button
        variant={variant}
        disabled={full !== null}
        aria-describedby={isEnd && full === null ? undefined : id}
        onClick={onAdd}
      >
        {beside !== "instead" && <Plus aria-hidden className="size-4.5 shrink-0" />}
        {say({
          key: isEnd
            ? "modules.training.routines.editor.library.preview.addToEnd"
            : beside === "instead"
              ? "modules.training.routines.libraryChange.replaceWith.this"
              : "modules.training.routines.editor.library.preview.add",
        })}
      </Button>
    </div>
  );
}

/** What the exercise is. It takes focus, so that a keyboard can scroll it: nothing in it does. */
function About({ exercise }: { exercise: ExerciseSummary }) {
  const say = useTrainingText();
  const requirement = useRequirementText();
  return (
    <div
      role="group"
      aria-label={say({
        key: "modules.training.routines.editor.library.preview.about",
        values: { name: exercise.name },
      })}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a keyboard scrolls the preview from here
      tabIndex={0}
      className="@container flex flex-col gap-5"
    >
      <Description id={exercise.id} />
      <MusclesPanel worked={exercise.muscleGroups} legend="text" />
      <dl className="border-border border-t pt-4">
        <dt className="text-text-muted text-sm">
          {say({ key: "modules.training.detail.equipment" })}
        </dt>
        <dd className="font-semibold">{requirement(exercise.equipmentRequirement)}</dd>
      </dl>
    </div>
  );
}

/** Its description, which the library's list doesn't hold, so it loads with the preview. */
function Description({ id }: { id: string }) {
  const say = useTrainingText();
  const text = useText();
  const query = useQuery(exerciseQuery(useClient(), id));
  if (query.isPending) return <DelayedSpinner className="min-h-24" />;
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p>{say({ key: "modules.training.routines.editor.library.preview.loadFailed" })}</p>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {text({ key: "core.actions.tryAgain" })}
        </Button>
      </div>
    );
  }
  const { description } = query.data;
  return description === null ? null : <p>{description}</p>;
}
