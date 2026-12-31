import { Activity, Dumbbell, type LucideIcon } from "lucide-react";
import type { Ref } from "react";
import { useTrainingText } from "../training-text.ts";
import { activitiesText } from "./activities-text.ts";
import type { Routine } from "./routines-query.ts";

/** What a routine is: its name, whose it is and its level, what it's for, and what it holds. */
export function RoutineHeader({
  routine,
  headingRef,
}: {
  routine: Routine;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const say = useTrainingText();
  const { origin, level, description, activityCategories, exercises } = routine;
  const byline = [
    say({
      key:
        origin === "private"
          ? "modules.training.routines.private"
          : "modules.training.routines.system",
    }),
    ...(level === null ? [] : [say({ key: `modules.training.routines.level.${level}` })]),
  ];
  return (
    <header className="border-border flex flex-col gap-3 border-b pb-3 sm:pb-5">
      <div className="min-w-0">
        {/* Takes focus when the routine opens from the list, whose link had it. */}
        <h2
          id="routine-name"
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl break-words outline-none"
        >
          {routine.name}
        </h2>
        <p className="text-text-muted">{byline.join(" · ")}</p>
      </div>
      {description !== null && (
        <p className="max-w-[65ch] text-lg break-words whitespace-pre-line">{description}</p>
      )}
      {exercises.length > 0 && (
        <ul className="text-text-muted flex flex-wrap gap-x-5 gap-y-1">
          {activityCategories.length > 0 && (
            <Fact icon={Activity}>{activitiesText(activityCategories)}</Fact>
          )}
          <Fact icon={Dumbbell} iconClass="rotate-45">
            {say({
              key: "modules.training.routines.exercises",
              values: { count: exercises.length },
            })}
          </Fact>
        </ul>
      )}
    </header>
  );
}

function Fact({
  icon: Icon,
  iconClass = "",
  children,
}: {
  icon: LucideIcon;
  iconClass?: string;
  children: string;
}) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <Icon aria-hidden className={`size-4.5 shrink-0 ${iconClass}`} />
      <span>{children}</span>
    </li>
  );
}
