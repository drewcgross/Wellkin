import { RoutineLevel } from "../routine/routine-document.ts";
import { meters, minutes, reps, seconds, secondsPerKilometer } from "../seed/routine-steps.ts";
import type { StarterRoutine } from "./starter.ts";

/** Cardio endurance's routines on foot, then the two in no group. */
export const CARDIO_ROUTINES: readonly StarterRoutine[] = [
  {
    key: "easy-run",
    name: "Easy run",
    level: RoutineLevel.Beginner,
    description: "A relaxed run with a walk at each end.",
    note: "Slow down or walk whenever you can't talk in full sentences.",
    steps: (build, exercise) => [
      build.exercise(exercise("walking"), 1, { duration: minutes(5) }),
      build.exercise(
        exercise("running"),
        1,
        { duration: minutes(30, 40) },
        { note: "Easy enough to talk." },
      ),
      build.exercise(exercise("walking"), 1, { duration: minutes(5) }),
    ],
  },
  {
    key: "tempo-run",
    name: "Tempo run",
    level: RoutineLevel.Intermediate,
    description: "One long stretch at a strong, even pace, between two easy ones.",
    note: null,
    steps: (build, exercise) => [
      build.exercise(exercise("running"), 1, { duration: minutes(10) }, { note: "Easy." }),
      build.exercise(
        exercise("running"),
        1,
        { duration: minutes(20) },
        { note: "Hard but steady: a few words at a time, no more." },
      ),
      build.exercise(exercise("running"), 1, { duration: minutes(10) }, { note: "Easy again." }),
    ],
  },
  {
    key: "hill-repeats",
    name: "Hill repeats",
    level: RoutineLevel.Intermediate,
    description: "Short climbs at a strong effort, with a walk back down after each.",
    note: "Choose a hill you can run up for a full minute.",
    steps: (build, exercise) => [
      build.exercise(
        exercise("running"),
        1,
        { duration: minutes(10) },
        { note: "Easy, on the flat." },
      ),
      build.exercise(
        exercise("front-to-back-leg-swing"),
        1,
        { repetitions: reps(10) },
        { note: "Hold on to a post, a fence or a tree." },
      ),
      build.series(8, [
        build.member(
          exercise("running"),
          { duration: minutes(1) },
          "Uphill. Short steps, eyes ahead.",
        ),
        build.member(
          exercise("walking"),
          { duration: seconds(90, 120) },
          "Back down to where you started.",
        ),
      ]),
      build.exercise(
        exercise("running"),
        1,
        { duration: minutes(10) },
        { note: "Easy, on the flat." },
      ),
    ],
  },
  {
    key: "long-run",
    name: "Long run",
    level: RoutineLevel.Intermediate,
    description: "The longest run of the group, at an easy pace throughout.",
    note: "The pace is only a starting point. Make a copy to set your own distance and pace.",
    steps: (build, exercise) => [
      build.exercise(exercise("walking"), 1, { duration: minutes(5) }),
      build.exercise(
        exercise("running"),
        1,
        { distance: meters(12000), pace: secondsPerKilometer(360, 420) },
        { note: "Hold back at the start, so the last stretch feels like the first." },
      ),
      build.exercise(exercise("walking"), 1, { duration: minutes(5) }),
      build.exercise(exercise("standing-calf-stretch"), 1, { hold: seconds(45) }),
      build.exercise(exercise("standing-hamstring-stretch"), 1, { hold: minutes(1) }),
    ],
  },
  {
    key: "recovery-walk",
    name: "Recovery walk",
    level: RoutineLevel.Beginner,
    description: "An easy walk and two stretches, for when you want something gentle.",
    note: null,
    steps: (build, exercise) => [
      build.exercise(
        exercise("walking"),
        1,
        { duration: minutes(30, 40) },
        { note: "Relaxed, wherever you like to walk." },
      ),
      build.exercise(exercise("standing-calf-stretch"), 2, { hold: seconds(30) }),
      build.exercise(exercise("kneeling-hip-flexor-stretch"), 2, { hold: seconds(30) }),
    ],
  },
  {
    key: "running-intervals",
    name: "Running intervals",
    level: RoutineLevel.Intermediate,
    description: "Four fast runs at a steady pace, with a walk after each to get your breath back.",
    note: "Make a copy to set your own pace.",
    steps: (build, exercise) => [
      build.warmUp(minutes(10), "Walk, then jog, until you feel ready to run faster."),
      build.series(4, [
        build.member(
          exercise("running"),
          { distance: meters(1000), pace: secondsPerKilometer(300, 330) },
          "Aim for the same time in every round.",
        ),
        build.member(exercise("walking"), { duration: minutes(2) }),
      ]),
      build.cooldown(minutes(10), "Jog or walk until your breathing settles."),
    ],
  },
  {
    key: "day-hike",
    name: "Day hike",
    level: null,
    description: "A day on foot, as long and as far as you like.",
    note: "Pack water, food and a layer for the weather, and tell someone your route.",
    steps: (build, exercise) => [build.exercise(exercise("hiking"), 1)],
  },
];
