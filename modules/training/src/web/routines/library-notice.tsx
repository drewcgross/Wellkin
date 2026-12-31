import { TextLink } from "@wellkin/core/web";
import { CircleAlert, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { meaningChanges } from "../../routine/changed-meaning.ts";
import { ExerciseState } from "../../routine/exercise-state.ts";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import { useTrainingText } from "../training-text.ts";
import { changesText } from "./library-change-text.ts";
import { SPACE } from "./step-parts.tsx";
import type { StepView } from "./step-view.ts";

const ICONS = { gone: CircleAlert, updated: RefreshCw } as const;

/** One thing that happened to a step's exercise in the library, and what can be done about it. */
export function LibraryNotice({
  kind,
  text,
  children,
  tone = "text-warning",
  className = "",
}: {
  /** `gone`: retired or removed. */
  kind: keyof typeof ICONS;
  /** What happened, already rendered. */
  text: string;
  /** The way to act on it. */
  children?: ReactNode;
  /** The icon's colour. */
  tone?: "text-warning" | "text-inherit";
  className?: string;
}) {
  const Icon = ICONS[kind];
  return (
    <div className={`flex gap-2 ${className}`}>
      <Icon aria-hidden className={`mt-0.5 size-4.5 shrink-0 ${tone}`} />
      <div className="min-w-0">
        {text}
        {children}
      </div>
    </div>
  );
}

/**
 * On a routine's page, what became of a step's exercise since the step was written. That it was
 * updated is said only to the routine's owner, who can review it in the editor.
 */
export function LibraryNotices({
  step,
  view,
}: {
  step: { id: string; exerciseId: string; meaning: AdoptedMeaning };
  view: StepView;
}) {
  const say = useTrainingText();
  const exercise = view.exerciseOf(step.exerciseId);
  if (exercise === undefined) return null;
  const replacePath = view.replacePath(step.id);
  const changes =
    replacePath === null || exercise.meaning === null
      ? null
      : meaningChanges(step.meaning, exercise.meaning);
  const gone =
    exercise.state === ExerciseState.Retired
      ? replacePath === null
        ? "retired.system"
        : "retired"
      : exercise.state === ExerciseState.Removed
        ? "removed"
        : null;
  return (
    <>
      {gone !== null && (
        <LibraryNotice
          kind="gone"
          text={say({ key: `modules.training.routines.libraryChange.${gone}` })}
          tone="text-inherit"
          className="pt-1.5 pb-1 text-sm"
        >
          {replacePath !== null && (
            <>
              {SPACE}
              {/* Keeps its target without spreading the lines around it. */}
              <TextLink
                to={replacePath}
                className="-my-3"
                aria-label={say({
                  key: "modules.training.routines.libraryChange.replace.named",
                  values: {
                    name:
                      exercise.name ?? say({ key: "modules.training.routines.exercise.removed" }),
                  },
                })}
              >
                {say({ key: "modules.training.routines.libraryChange.replace" })}
              </TextLink>
            </>
          )}
        </LibraryNotice>
      )}
      {changes !== null && exercise.meaning !== null && (
        <LibraryNotice
          kind="updated"
          text={changesText(changes, exercise.meaning, say)}
          tone="text-inherit"
          className="pt-1 text-sm"
        />
      )}
    </>
  );
}
