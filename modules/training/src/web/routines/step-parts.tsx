import { MessageSquare } from "lucide-react";
import { Fragment, type ReactNode, useState } from "react";
import { Link } from "react-router";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import type { Targets } from "../../routine/targets.ts";
import { Laterality } from "../../vocabulary/exercise-terms.ts";
import { useTrainingText } from "../training-text.ts";
import { estimateText } from "./estimate-text.ts";
import { useRoutineScope } from "./routine-scope.tsx";
import type { RoutineExercise } from "./routines-query.ts";
import { shortened } from "./shortened.ts";
import { needsPhrase } from "./summary-text.ts";
import type { TargetContext } from "./target-text.ts";

// The small parts every kind of step on a routine's page shares.

/** Keeps words apart for assistive technology; a bare `{" "}` is a literal. */
export const SPACE = " ";

const MORE =
  "mt-0.5 min-h-6 rounded-md font-semibold underline underline-offset-3 @max-[327px]:block @max-[327px]:w-fit";

/** Longer notes on a step are cut, with the rest behind Show more. */
const STEP_NOTE = { over: 100, to: 80 };

/** `children`, cut short with Show more when they are long. */
export function LongText({
  children,
  over,
  to,
  moreBelow = false,
}: {
  children: string;
  /** Cut only text longer than this. */
  over: number;
  /** The length it is cut to. */
  to: number;
  /** Puts Show more on a line of its own. */
  moreBelow?: boolean;
}) {
  const say = useTrainingText();
  const [open, setOpen] = useState(false);
  const long = children.length > over;
  return (
    <>
      <span className="whitespace-pre-line">
        {long && !open ? shortened(children, to) : children}
      </span>
      {long && (
        <>
          {SPACE}
          <button
            type="button"
            aria-expanded={open}
            className={`${MORE} ${moreBelow ? "block" : "inline-block"}`}
            onClick={() => setOpen(!open)}
          >
            {say({
              key: open
                ? "modules.training.routines.showLess"
                : "modules.training.routines.showMore",
            })}
          </button>
        </>
      )}
    </>
  );
}

/** The author's note on a step, behind its icon. */
export function StepNote({ note, tone }: { note: string | null; tone: "muted" | "brand" }) {
  const say = useTrainingText();
  if (note === null) return null;
  return (
    <div className="flex gap-1.5 pt-1 text-sm">
      <span className={`pt-0.5 ${tone === "brand" ? "text-accent-border" : "text-text-muted"}`}>
        <MessageSquare aria-hidden className="size-4" />
      </span>
      <div className="min-w-0 break-words">
        <span className="sr-only">{say({ key: "modules.training.routines.noteOf" })} </span>
        <LongText {...STEP_NOTE}>{note}</LongText>
      </div>
    </div>
  );
}

/** `children` with each hyphenated word kept on one line ("Push-up", "Warm-up 1"). */
export function WholeWords({ children }: { children: string }) {
  let at = 0;
  return children.split(/(\S*-\S*)/).map((part) => {
    const key = at;
    at += part.length + 1;
    return part.includes("-") ? (
      <span key={key} className="whitespace-nowrap @max-[260px]:whitespace-normal">
        {part}
      </span>
    ) : (
      <Fragment key={key}>{part}</Fragment>
    );
  });
}

/** An exercise's name, leading to its page unless it was removed. */
export function ExerciseName({ exercise }: { exercise: RoutineExercise | undefined }): ReactNode {
  const say = useTrainingText();
  const { exercisePath } = useRoutineScope();
  if (exercise === undefined || exercise.name === null)
    return say({ key: "modules.training.routines.exercise.removed" });
  return (
    <Link
      to={exercisePath(exercise.id)}
      className="rounded-md text-inherit no-underline hover:underline hover:underline-offset-3"
    >
      <WholeWords>{exercise.name}</WholeWords>
    </Link>
  );
}

/** Under an exercise's name, the equipment it needs that the user hasn't listed. */
export function NotListed({
  needs,
}: {
  needs: readonly { alternatives: readonly { name: string }[] }[];
}) {
  const say = useTrainingText();
  if (needs.length === 0) return null;
  return (
    <span className="text-sm">
      {say({
        key: "modules.training.routines.equipment.notListed",
        values: { equipment: needsPhrase(needs, say) },
      })}
    </span>
  );
}

/** Says that the targets are for each side, for an exercise done one side at a time. */
export function EachSide({ meaning, tone }: { meaning: AdoptedMeaning; tone: "muted" | "brand" }) {
  const say = useTrainingText();
  if (meaning.laterality !== Laterality.Unilateral) return null;
  return (
    <span
      className={`shrink-0 rounded-full border px-2 text-sm font-normal whitespace-nowrap ${tone === "brand" ? "border-accent-border" : "border-border-strong"}`}
    >
      {say({ key: "modules.training.routines.exercise.eachSide" })}
    </span>
  );
}

/** Under a paced distance or duration, the estimate of the other. */
export function EstimateLine({
  targets,
  context,
  tone,
}: {
  targets: Targets;
  context: TargetContext;
  tone: "muted" | "brand";
}) {
  const estimate = estimateText(targets, context);
  if (estimate === null) return null;
  return (
    <div className={`text-sm ${tone === "brand" ? "text-accent-border" : "text-text-muted"}`}>
      {estimate}
    </div>
  );
}

/** In place of a value nobody stated. */
export function NotStated() {
  const say = useTrainingText();
  return (
    <span className="text-text-muted">{say({ key: "modules.training.routines.value.none" })}</span>
  );
}
