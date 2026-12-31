import {
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
} from "../../../seed/routine-steps.ts";
import { EXERCISE } from "../../routines/story-exercises.fixtures.ts";
import { build, define, type StoryRoutine } from "../../routines/story-routine.fixtures.ts";
import { WELLKIN_ROUTINES } from "../../routines/wellkin-routines.fixtures.ts";
import type { GroupRoutine } from "./groups-query.ts";

// The groups' routines in full, for a look at one from its group's editor.

const OTHERS = [
  define({
    name: "Lower body two",
    description: "Squat and hinge, then calves and core.",
    steps: [
      build.warmUp(minutes(8)),
      build.series(3, []),
      build.exercise(
        EXERCISE.barbellRomanianDeadlift.id,
        3,
        { repetitions: reps(8) },
        { recovery: minutes(2) },
      ),
      build.exercise(
        EXERCISE.singleLegCalfRaise.id,
        3,
        { repetitions: reps(12) },
        { recovery: minutes(1) },
      ),
      build.exercise(
        EXERCISE.hangingKneeRaise.id,
        3,
        { repetitions: reps(10) },
        { recovery: minutes(1) },
      ),
      build.cooldown(minutes(5)),
    ],
  }),
  define({
    name: "Kettlebells and cardio",
    description: "A steady row, a kettlebell series, then an easy run.",
    steps: [
      build.warmUp(minutes(5)),
      build.exercise(EXERCISE.indoorRowing.id, 1, {
        distance: meters(2000),
        pace: secondsPerKilometer(260, 280),
      }),
      build.rest(minutes(2)),
      build.series(
        3,
        [
          build.member(EXERCISE.kettlebellSwing.id, { repetitions: reps(15), load: kilograms(16) }),
          build.member(EXERCISE.gobletSquat.id, [
            { repetitions: reps(12), load: kilograms(12) },
            { repetitions: reps(10), load: kilograms(16) },
            { repetitions: reps(8), load: kilograms(20) },
          ]),
          build.member(EXERCISE.suitcaseCarry.id, { duration: seconds(40), load: kilograms(16) }),
        ],
        { recovery: seconds(90) },
      ),
      build.exercise(EXERCISE.plank.id, 3, { hold: seconds(45) }, { recovery: minutes(1) }),
      build.exercise(
        EXERCISE.running.id,
        1,
        { duration: minutes(10) },
        { note: "Easy enough to talk." },
      ),
      build.cooldown(minutes(5)),
    ],
  }),
];
/** The retired one was replaced by a routine with the same steps. */
const SAME_STEPS: Readonly<Record<string, string>> = { "Upper body two": "Upper body strength" };

const FULL = new Map([...WELLKIN_ROUTINES, ...OTHERS].map(({ full }) => [full.name, full]));

/** `routine` as its preview reads it: its steps, and the facts its group knows of it. */
export function inFull(routine: GroupRoutine): StoryRoutine["full"] | undefined {
  const full = FULL.get(SAME_STEPS[routine.name] ?? routine.name);
  if (full === undefined) return undefined;
  const { name, id, level, time, muscles, ready, retiredAt, exerciseCount } = routine;
  return {
    ...full,
    origin: "system",
    name,
    id,
    level,
    time,
    muscles,
    ready,
    retiredAt,
    exerciseCount,
  };
}
