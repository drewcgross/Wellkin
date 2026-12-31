import type { useText } from "@wellkin/core/web";
import { groupTime, MuscleInformation, musclesKnown } from "../../routine/group-facts.ts";
import { exercisesText } from "../names-text.ts";
import type { Say } from "../training-text.ts";
import type { RoutineGroupItem, RoutineSummary } from "./routines-query.ts";
import { timeText } from "./time-text.ts";

// What a group of routines says of itself, in words.

/** Its level, unless it has none, and how many routines it has: "Beginner", "3 routines". */
export const groupFacts = (
  { level, routines }: Pick<RoutineGroupItem, "level" | "routines">,
  say: Say,
): string[] => [
  ...(level === null ? [] : [say({ key: `modules.training.routines.level.${level}` })]),
  say({ key: "modules.training.routines.count", values: { count: routines.length } }),
];

/** How long each of its routines takes: "About 30 min each", or that there is no estimate. */
export function groupTimeText(
  routines: readonly Pick<RoutineSummary, "time">[],
  context: { say: Say; text: ReturnType<typeof useText> },
): string {
  const time = groupTime(routines.map((routine) => routine.time));
  const each = timeText(time, context);
  return time === null
    ? each
    : context.say({ key: "modules.training.routineGroups.time", values: { time: each } });
}

/**
 * Which of `routines` don't say all they work, and, where figures shade the rest (`isShaded`), what
 * that means; null when every one does.
 */
export function missingMuscles(
  routines: readonly Pick<RoutineSummary, "name" | "muscles">[],
  { say, isShaded }: { say: Say; isShaded: boolean },
): string | null {
  const namesOf = (known: MuscleInformation) =>
    routines.filter(({ muscles }) => musclesKnown(muscles) === known).map(({ name }) => name);
  const [none, some] = [namesOf(MuscleInformation.None), namesOf(MuscleInformation.Some)];
  if (none.length + some.length === 0) return null;
  return [
    ...(none.length > 0
      ? [
          say({
            key: "modules.training.routineGroups.muscleInformation.none",
            values: { routines: exercisesText(none) },
          }),
        ]
      : []),
    ...(some.length > 0
      ? [
          say({
            key: "modules.training.routineGroups.muscleInformation.some",
            values: { routines: exercisesText(some) },
          }),
        ]
      : []),
    ...(isShaded
      ? [say({ key: "modules.training.routineGroups.muscleInformation.unshaded" })]
      : []),
  ].join(" ");
}
