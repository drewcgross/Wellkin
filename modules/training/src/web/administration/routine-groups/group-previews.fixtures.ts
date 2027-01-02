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
/** Everything a step can say beside its targets, and an exercise retired since. */
const withNotes = define({
  name: "Heavy pulls",
  origin: "system",
  level: "advanced",
  description: "One heavy lift, then lighter work for the same muscles.",
  note: "Leave a day between this and your last heavy session. Stop a set when the bar slows, even with repetitions left.",
  steps: [
    build.warmUp(minutes(8), "Finish with a few light hinges."),
    build.instruction("Load the bar and set out the dumbbells before you start."),
    build.exerciseBySet(
      EXERCISE.barbellDeadlift.id,
      [
        build.set({ repetitions: reps(5), load: kilograms(60) }, { warmUp: true }),
        build.set(
          { repetitions: reps(5), load: kilograms(100) },
          { recovery: minutes(3), note: "Reset your grip between repetitions." },
        ),
        build.set({ repetitions: reps(3), load: kilograms(110) }, { recovery: minutes(4) }),
        build.set({ repetitions: reps(5), load: kilograms(90) }),
      ],
      { note: "Use a belt only on the heaviest set." },
    ),
    build.exercise(
      EXERCISE.dumbbellUprightRow.id,
      3,
      { repetitions: reps(12) },
      { recovery: minutes(1) },
    ),
    {
      ...build.series(
        3,
        [
          build.member(EXERCISE.barbellBentOverRow.id, { repetitions: reps(10) }),
          build.member(EXERCISE.hangingKneeRaise.id, { repetitions: reps(10) }, "No swinging."),
        ],
        { note: "Keep the same bar for both." },
      ),
      recovery: { time: null, note: "Until your breathing settles." },
    },
  ],
});
/** One of its exercises was removed outside the app. */
const withRemoved = define({
  name: "Old circuit",
  origin: "system",
  level: "beginner",
  steps: [
    build.exercise(EXERCISE.removed.id, 3, { repetitions: reps(10) }, { recovery: minutes(1) }),
    build.series(
      2,
      [
        build.member(EXERCISE.plank.id, { hold: seconds(30) }),
        build.member(EXERCISE.removed.id, { repetitions: reps(10) }),
      ],
      { recovery: minutes(1) },
    ),
  ],
});
/** Routines of no board, for what their previews say of them. */
export const PREVIEWED = {
  withNotes: withNotes.summary,
  withRemoved: withRemoved.summary,
} as const satisfies Record<string, GroupRoutine>;

/** The retired one was replaced by a routine with the same steps. */
const SAME_STEPS: Readonly<Record<string, string>> = { "Upper body two": "Upper body strength" };

const FULL = new Map(
  [...WELLKIN_ROUTINES, ...OTHERS, withNotes, withRemoved].map(({ full }) => [full.name, full]),
);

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
