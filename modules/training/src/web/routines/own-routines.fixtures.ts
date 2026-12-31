import {
  inReserve,
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
  toFailure,
} from "../../seed/routine-steps.ts";
import { EXERCISE } from "./story-exercises.fixtures.ts";
import { build, define, type StoryRoutine } from "./story-routine.fixtures.ts";

/** Lena's retired routine, listed only when asked for. */
export const RETIRED_ROUTINE: StoryRoutine = define({
  name: "Old push day",
  retiredAt: "2026-12-20T08:00:00.000Z",
  steps: [
    build.exercise(
      EXERCISE.dumbbellBenchPress.id,
      3,
      { repetitions: reps(10) },
      { recovery: seconds(90) },
    ),
    build.exercise(
      EXERCISE.dumbbellShoulderPress.id,
      3,
      { repetitions: reps(10) },
      { recovery: seconds(90) },
    ),
    build.exercise(
      EXERCISE.overheadDumbbellTricepsExtension.id,
      3,
      { repetitions: reps(12) },
      { recovery: minutes(1) },
    ),
  ],
});

/** Lena's routines, as the approved boards draw them. */
export const OWN_ROUTINES: readonly StoryRoutine[] = [
  define({
    name: "Upper body superset",
    level: "intermediate",
    description: "Press and pull together, then squats.",
    note: "Add 2.5 kg to the bench press once all three rounds feel easy. Leave a day before the next lower body routine.",
    steps: [
      build.warmUp(minutes(5)),
      build.series(
        3,
        [
          build.member(EXERCISE.barbellBenchPress.id, {
            repetitions: reps(8),
            load: kilograms(60),
          }),
          build.member(EXERCISE.barbellBentOverRow.id, {
            repetitions: reps(8),
            load: kilograms(50),
          }),
        ],
        { recovery: seconds(90) },
      ),
      build.rest(minutes(2, 3)),
      build.exerciseBySet(EXERCISE.barbellBackSquat.id, [
        build.set(
          { repetitions: reps(5), load: kilograms(40) },
          { warmUp: true, recovery: minutes(1) },
        ),
        build.set(
          { repetitions: reps(3), load: kilograms(60) },
          { warmUp: true, recovery: seconds(90) },
        ),
        build.set(
          { repetitions: reps(5), load: kilograms(80), "reps-in-reserve": inReserve(2) },
          { recovery: minutes(2, 3), note: "Pause for a second at the bottom." },
        ),
        build.set(
          { repetitions: reps(5), load: kilograms(80), "reps-in-reserve": inReserve(2) },
          { recovery: minutes(2, 3) },
        ),
        build.set(
          { repetitions: toFailure, load: kilograms(70) },
          { note: "Stop when your back starts to round." },
        ),
      ]),
      build.rest(minutes(2)),
      build.exercise(EXERCISE.pushUp.id, 1, { repetitions: toFailure }),
      build.instruction("Put the bar away before the cooldown."),
      build.cooldown(minutes(5)),
    ],
  }),
  define({ name: "Saturday long hike", steps: [build.exercise(EXERCISE.hiking.id, 1, {})] }),
  define({
    name: "Boxing and core",
    steps: [
      build.warmUp(minutes(5)),
      build.series(6, [build.member(EXERCISE.shadowboxing.id, { duration: minutes(3) })], {
        recovery: minutes(1),
      }),
      build.rest(minutes(2)),
      build.exercise(EXERCISE.bandTwist.id, 3, { repetitions: reps(12) }, { recovery: minutes(1) }),
      build.exercise(EXERCISE.plank.id, 3, { hold: seconds(45) }, { recovery: minutes(1) }),
      build.exercise(
        EXERCISE.russianTwist.id,
        3,
        { repetitions: reps(20) },
        { recovery: minutes(1) },
      ),
      build.cooldown(minutes(5)),
    ],
  }),
  define({ name: "Tuesday routine", steps: [] }),
  define({
    name: "Hill sprints",
    description: "Short climbs, walking back down.",
    steps: [
      build.warmUp(minutes(10)),
      build.series(4, [], { recovery: seconds(90) }),
      build.exercise(EXERCISE.running.id, 1, { duration: minutes(10) }),
      build.instruction(),
      build.cooldown(),
    ],
  }),
  define({
    name: "Run/walk intervals",
    level: "beginner",
    description: "Fast 400s with walking between.",
    note: "Use the flat loop by the river.",
    steps: [
      build.warmUp(minutes(5, 10), "Easy walk, building to a brisk pace."),
      build.exercise(EXERCISE.running.id, 1, {
        distance: meters(1000),
        pace: secondsPerKilometer(360, 390),
      }),
      build.series(6, [
        build.member(EXERCISE.running.id, {
          distance: meters(400),
          pace: secondsPerKilometer(270, 300),
        }),
        build.member(EXERCISE.walking.id, { duration: seconds(90) }),
      ]),
      build.exercise(EXERCISE.running.id, 1, {
        duration: minutes(12, 15),
        pace: secondsPerKilometer(330, 360),
      }),
      build.cooldown(minutes(5)),
    ],
  }),
  define({
    name: "Row, lift and run",
    level: "intermediate",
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
          build.member(EXERCISE.suitcaseCarry.id, { load: kilograms(16), duration: seconds(40) }),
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
  define({
    name: "Full body, spring",
    adopted: { [EXERCISE.gobletSquat.id]: { loadBasis: "total" } },
    steps: [
      build.warmUp(minutes(5)),
      build.exercise(
        EXERCISE.dumbbellUprightRow.id,
        3,
        { repetitions: reps(10), load: kilograms(12) },
        { recovery: seconds(90) },
      ),
      build.series(
        3,
        [
          build.member(EXERCISE.gobletSquat.id, { repetitions: reps(12), load: kilograms(16) }),
          build.member(EXERCISE.pushUp.id, { repetitions: reps(12) }),
        ],
        { recovery: seconds(90) },
      ),
      build.exercise(EXERCISE.removed.id, 3, { repetitions: reps(10) }, { recovery: minutes(1) }),
      build.exercise(EXERCISE.plank.id, 3, { hold: seconds(45) }, { recovery: minutes(1) }),
      build.cooldown(minutes(5)),
    ],
  }),
  define({
    name: "Pull day with notes",
    level: "advanced",
    description: "Heavy pulls, then two lighter exercises.",
    note: "Week one is for finding loads, so leave every set with something in hand. From week two, add 2.5 kg to the deadlift whenever the last set still moves quickly. If grip gives out before your back does, use straps on the last two sets only. Skip the curls when this comes the day before climbing.",
    steps: [
      build.warmUp(minutes(10), "Rowing machine first, then hinges with the empty bar."),
      build.exerciseBySet(
        EXERCISE.barbellDeadlift.id,
        [
          build.set(
            { repetitions: reps(5), load: kilograms(60) },
            { warmUp: true, recovery: seconds(90) },
          ),
          build.set(
            { repetitions: reps(3), load: kilograms(80) },
            { warmUp: true, recovery: minutes(2), note: "Same speed as the working sets." },
          ),
          build.set(
            { repetitions: reps(5), load: kilograms(100), "reps-in-reserve": inReserve(3) },
            { recovery: minutes(3), note: "If this feels heavy, stay at 100 kg today." },
          ),
          build.set(
            { repetitions: reps(5), load: kilograms(100), "reps-in-reserve": inReserve(3) },
            { recovery: minutes(3) },
          ),
          build.set(
            { repetitions: reps(5), load: kilograms(105), "reps-in-reserve": inReserve(2) },
            { recovery: minutes(3), note: "Straps are fine from here." },
          ),
          build.set(
            { repetitions: toFailure, load: kilograms(90) },
            {
              note: "Stop as soon as your lower back moves. This set is about control, so a short set is a good set.",
            },
          ),
        ],
        {
          note: "Reset between every rep. Take the slack out of the bar before you pull, keep it against your legs all the way up, and put it down under control instead of dropping it.",
        },
      ),
      build.rest(minutes(3, 4), "Longer if you are still breathing hard."),
      build.series(
        3,
        [
          build.member(
            EXERCISE.barbellBentOverRow.id,
            { repetitions: reps(8), load: kilograms(50) },
            "Pull to the bottom of your ribs.",
          ),
          build.member(
            EXERCISE.hammerCurl.id,
            { repetitions: reps(12), load: kilograms(10) },
            "Keep your elbows still. If you have to swing, drop 2 kg and carry on with the same number of reps.",
          ),
        ],
        {
          recovery: seconds(90),
          note: "Lighter than you think. The second exercise is the one that suffers.",
        },
      ),
      build.cooldown(minutes(5)),
    ],
  }),
];
