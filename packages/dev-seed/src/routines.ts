import {
  inReserve,
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
  type StepInput,
  stepBuilder,
  toFailure,
} from "@wellkin/training/seed";
import { baselineId, type SeedRoutine } from "@wellkin/training/seed/server";
import { uuidV5 } from "@wellkin/core/seed";

// The routines the seed adds, over exercises from Training's baseline catalogue. Between them they
// hold every step kind, target and shape a routine's page shows.

// Fixed forever: changing it changes the id of every routine the seed writes.
const ROUTINE_NAMESPACE = "8d9f3c52-0b0a-4c39-8c55-6a4be0a2f1d7";

/** An id that comes from `name`, so it is the same in every dev database. */
export const routineSeedId = (name: string) => uuidV5(`dev-seed:${name}`, ROUTINE_NAMESPACE);

export const exercise = (catalogueKey: string) => baselineId("exercise", catalogueKey);

/**
 * A routine whose id, and its steps' and sets', come from its `key`, so they are the same in every
 * dev database.
 */
export function routine(
  key: string,
  ownerId: string | null,
  details: Omit<SeedRoutine, "id" | "ownerId" | "steps">,
  stepsOf: (build: ReturnType<typeof stepBuilder>) => StepInput[],
): SeedRoutine {
  const id = routineSeedId(`routine:${ownerId ?? "wellkin"}:${key}`);
  let step = 0;
  const build = stepBuilder(() => uuidV5(`${id}:${++step}`, ROUTINE_NAMESPACE));
  return { id, ownerId, ...details, steps: stepsOf(build) };
}

/** The long-history persona's own. */
export const ownRoutines = (ownerId: string): SeedRoutine[] => [
  routine(
    "lower-body-strength",
    ownerId,
    {
      name: "Lower body strength",
      level: "intermediate",
      description: "Squat and hinge, then calves.",
      note: "Add 2.5 kg to the squat once every set feels easy.",
    },
    (build) => [
      build.warmUp(minutes(8), "Easy bike, then a few squats without weight."),
      build.exerciseBySet(exercise("barbell-back-squat"), [
        build.set(
          { repetitions: reps(5), load: kilograms(40) },
          { warmUp: true, recovery: seconds(60) },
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
        build.set({ repetitions: toFailure, load: kilograms(70) }),
      ]),
      build.rest(minutes(2)),
      build.exercise(
        exercise("barbell-romanian-deadlift"),
        3,
        { repetitions: reps(8, 10), load: kilograms(60) },
        { recovery: minutes(2) },
      ),
      build.exercise(
        exercise("single-leg-calf-raise"),
        3,
        { repetitions: reps(12) },
        { recovery: seconds(60) },
      ),
      build.instruction("Put the bar and plates away."),
      build.cooldown(minutes(5)),
    ],
  ),
  routine(
    "upper-body-superset",
    ownerId,
    {
      name: "Upper body superset",
      level: "intermediate",
      description: "Press and pull together.",
    },
    (build) => [
      build.warmUp(minutes(5)),
      build.series(
        3,
        [
          build.member(exercise("barbell-bench-press"), {
            repetitions: reps(8),
            load: kilograms(60),
          }),
          build.member(exercise("barbell-bent-over-row"), [
            { repetitions: reps(10), load: kilograms(45) },
            { repetitions: reps(8), load: kilograms(50) },
            { repetitions: reps(6), load: kilograms(55) },
          ]),
        ],
        { recovery: seconds(90) },
      ),
      build.exercise(exercise("push-up"), 1, { repetitions: toFailure }),
      build.cooldown(minutes(5)),
    ],
  ),
  routine(
    "run-walk-intervals",
    ownerId,
    {
      name: "Run/walk intervals",
      level: "beginner",
      description: "Fast 400s with walking between.",
      note: "Use the flat loop by the river.",
    },
    (build) => [
      build.warmUp(minutes(5, 10), "Easy walk, building to a brisk pace."),
      build.exercise(exercise("running"), 1, {
        distance: meters(1000),
        pace: secondsPerKilometer(360, 390),
      }),
      build.series(6, [
        build.member(exercise("running"), {
          distance: meters(400),
          pace: secondsPerKilometer(270, 300),
        }),
        build.member(exercise("walking"), { duration: seconds(90) }),
      ]),
      build.exercise(exercise("running"), 1, {
        duration: minutes(12, 15),
        pace: secondsPerKilometer(330, 360),
      }),
      build.cooldown(minutes(5)),
    ],
  ),
  routine(
    "mma-rounds",
    ownerId,
    { name: "MMA rounds", description: "Bag, pads and ground work in timed rounds." },
    (build) => [
      build.warmUp(minutes(10)),
      build.series(3, [build.member(exercise("shadowboxing"), { duration: minutes(3) })], {
        recovery: seconds(60),
      }),
      build.instruction("Put your gloves on."),
      build.series(
        5,
        [
          build.member(
            exercise("heavy-bag"),
            { duration: minutes(3) },
            "Finish each round with knees.",
          ),
          build.member(exercise("burpee"), { repetitions: reps(10) }),
        ],
        { recovery: seconds(60) },
      ),
      build.exercise(exercise("brazilian-jiu-jitsu"), 1, { duration: minutes(15) }),
      build.cooldown(minutes(5)),
    ],
  ),
  routine("saturday-long-hike", ownerId, { name: "Saturday long hike" }, (build) => [
    build.exercise(exercise("hiking"), 1),
  ]),
  routine("tuesday-routine", ownerId, { name: "Tuesday routine" }, () => []),
];

/** Wellkin's, for every persona. */
export const wellkinRoutines = (): SeedRoutine[] => [
  routine(
    "bodyweight-circuit",
    null,
    {
      name: "Bodyweight circuit",
      level: "beginner",
      description: "Five exercises, one after another.",
    },
    (build) => [
      build.warmUp(minutes(3)),
      build.series(
        3,
        [
          build.member(exercise("bodyweight-squat"), { repetitions: reps(15) }),
          build.member(exercise("push-up"), { repetitions: reps(10) }),
          build.member(exercise("reverse-lunge"), { repetitions: reps(12) }),
          build.rest(seconds(30)),
          build.member(exercise("v-up"), { repetitions: reps(10) }),
          build.member(exercise("plank"), { hold: seconds(30) }),
        ],
        { recovery: minutes(2) },
      ),
      build.cooldown(minutes(3)),
    ],
  ),
  routine(
    "hip-and-shoulder-mobility",
    null,
    {
      name: "Hip and shoulder mobility",
      level: "beginner",
      description: "Slow stretches, held.",
      note: "Move slowly and keep breathing. Ease off if a stretch turns sharp.",
    },
    (build) => {
      const recovery = seconds(15);
      return [
        build.exercise(
          exercise("front-to-back-leg-swing"),
          2,
          { repetitions: reps(12) },
          { recovery, note: "Hold a wall if you need it." },
        ),
        build.exercise(
          exercise("kneeling-hip-flexor-stretch"),
          2,
          { hold: seconds(45) },
          { recovery },
        ),
        build.exercise(exercise("pigeon-pose"), 2, { hold: seconds(45) }, { recovery }),
        build.exercise(
          exercise("cross-body-shoulder-stretch"),
          2,
          { hold: seconds(30) },
          { recovery },
        ),
      ];
    },
  ),
];
