import { RoutineLevel } from "../routine/routine-document.ts";
import { inReserve, minutes, reps, seconds } from "../seed/routine-steps.ts";
import { ARM_CIRCLES, COOLDOWN } from "./notes.ts";
import type { StarterRoutine } from "./starter.ts";

/** Home strength bootcamp's jumping, boxing, cardio and core routines. */
export const BOOTCAMP_CONDITIONING: readonly StarterRoutine[] = [
  {
    key: "boxing-conditioning",
    name: "Boxing conditioning",
    level: RoutineLevel.Intermediate,
    description: "Shadowboxing either side of a bodyweight circuit.",
    note: "Keep your hands up and your feet moving. Nothing here needs a bag or gloves.",
    steps: (build, exercise) => [
      build.warmUp(
        minutes(8),
        "Bounce lightly from foot to foot, rolling your shoulders and turning your torso.",
      ),
      build.exercise(exercise("arm-circles"), 1, { repetitions: reps(20) }, { note: ARM_CIRCLES }),
      build.exercise(
        exercise("shadowboxing"),
        4,
        { duration: minutes(3) },
        {
          recovery: minutes(1),
          note: "Start with straight punches, add bent-arm hooks, then uppercuts, and mix all three in the last set.",
        },
      ),
      build.rest(minutes(2)),
      build.series(
        4,
        [
          build.member(exercise("high-knees"), { duration: seconds(30) }),
          build.member(exercise("push-up"), { repetitions: reps(10) }),
          build.member(exercise("mountain-climber"), { duration: seconds(30) }),
          build.member(exercise("bodyweight-squat"), { repetitions: reps(12) }),
        ],
        { recovery: minutes(1) },
      ),
      build.rest(minutes(2)),
      build.exercise(
        exercise("shadowboxing"),
        3,
        { duration: minutes(2) },
        { recovery: minutes(1), note: "Shorter sets, faster hands." },
      ),
      build.series(
        2,
        [
          build.member(exercise("bicycle-crunch"), { repetitions: reps(16) }, "Count every twist."),
          build.member(exercise("plank"), { hold: seconds(45) }),
        ],
        { recovery: seconds(30) },
      ),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "jump-training",
    name: "Jump training",
    level: RoutineLevel.Intermediate,
    description: "Two circuits of jumps and quick footwork, with no equipment.",
    note: "Land softly with your knees bent. When your landings get heavy, step instead of jumping.",
    steps: (build, exercise) => [
      build.warmUp(minutes(8), "March, then jog on the spot, and finish with a few small hops."),
      build.exercise(exercise("front-to-back-leg-swing"), 1, { repetitions: reps(12) }),
      build.exercise(
        exercise("bodyweight-squat"),
        3,
        { repetitions: reps(15) },
        { recovery: seconds(45) },
      ),
      build.series(
        4,
        [
          build.member(exercise("jump-squat"), { repetitions: reps(8) }),
          build.member(
            exercise("skater-jump"),
            { repetitions: reps(12) },
            "Count every jump, both sides together.",
          ),
          build.member(exercise("high-knees"), { duration: seconds(40) }),
        ],
        { recovery: seconds(75) },
      ),
      build.rest(minutes(2)),
      build.series(
        4,
        [
          build.member(
            exercise("jump-lunge"),
            { repetitions: reps(8) },
            "Count every jump. Swap for Reverse lunge to keep your feet on the floor.",
          ),
          build.member(exercise("jumping-jack"), { duration: seconds(45) }),
          build.member(exercise("wall-sit"), { hold: minutes(1) }),
        ],
        { recovery: seconds(75) },
      ),
      build.rest(minutes(2)),
      build.exercise(
        exercise("standing-calf-raise"),
        3,
        { repetitions: reps(15) },
        { recovery: seconds(30) },
      ),
      build.exercise(exercise("standing-quadriceps-stretch"), 1, { hold: seconds(45) }),
      build.exercise(exercise("standing-calf-stretch"), 1, { hold: seconds(45) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "core",
    name: "Core",
    level: RoutineLevel.Intermediate,
    description: "Two quick rounds on the floor for the front, sides and back of your middle.",
    note: "Good on its own or after another routine. Slow down before you cut a movement short.",
    steps: (build, exercise) => [
      build.exercise(exercise("cat-cow"), 1, { repetitions: reps(8) }),
      build.series(
        2,
        [
          build.member(exercise("plank"), { hold: seconds(45) }),
          build.member(exercise("bicycle-crunch"), { repetitions: reps(12) }, "Count every twist."),
          build.member(exercise("side-plank"), { hold: seconds(30) }),
          build.member(
            exercise("v-up"),
            { repetitions: reps(10) },
            "Bend your knees to make it easier.",
          ),
          build.member(exercise("superman"), { repetitions: reps(10) }),
          build.member(exercise("russian-twist"), { repetitions: reps(16) }, "Count every twist."),
          build.member(
            exercise("lying-leg-raise"),
            { repetitions: reps(10) },
            "Stop lowering when your back starts to lift.",
          ),
        ],
        { recovery: seconds(30) },
      ),
      build.exercise(exercise("cobra-pose"), 1, { hold: seconds(30) }),
      build.exercise(exercise("childs-pose"), 1, { hold: seconds(45) }),
    ],
  },
  {
    key: "full-body-core",
    name: "Full-body core",
    level: RoutineLevel.Intermediate,
    description:
      "Squats, carries and hangs that keep your middle braced while the rest of you moves.",
    note: "Clear some floor to walk on. With little room, walk back and forth, or march on the spot.",
    steps: (build, exercise) => [
      build.warmUp(
        minutes(8),
        "Walk or march, then add easy squats and slow turns from side to side.",
      ),
      build.exercise(
        exercise("worlds-greatest-stretch"),
        1,
        { repetitions: reps(10) },
        { note: "Five on each side." },
      ),
      build.series(
        4,
        [
          build.member(exercise("goblet-squat"), {
            repetitions: reps(10, 14),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(
            exercise("hanging-knee-raise"),
            { repetitions: reps(10) },
            "Keep the swing out of it.",
          ),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        5,
        [
          build.member(exercise("single-leg-romanian-deadlift"), {
            repetitions: reps(8),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(
            exercise("suitcase-carry"),
            { duration: seconds(30) },
            "Walk for the time. Stay upright: don't lean toward the weight.",
          ),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        4,
        [
          build.member(exercise("burpee"), { repetitions: reps(8) }),
          build.member(exercise("side-plank"), { hold: seconds(30) }),
          build.member(
            exercise("farmers-carry"),
            { duration: seconds(45) },
            "Walk for the time, with a weight you can grip throughout.",
          ),
        ],
        { recovery: seconds(75) },
      ),
      build.exercise(exercise("boat-pose"), 3, { hold: seconds(30) }, { recovery: seconds(30) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "cardio-mix",
    name: "Cardio mix",
    level: RoutineLevel.Intermediate,
    description: "Three circuits of jumps, boxing and floor work, with no equipment.",
    note: "Find a pace you can hold through all four rounds of a circuit.",
    steps: (build, exercise) => [
      build.warmUp(
        minutes(8),
        "March on the spot, lift your knees a little higher each minute, and circle your arms.",
      ),
      build.exercise(
        exercise("worlds-greatest-stretch"),
        1,
        { repetitions: reps(10) },
        { note: "Five on each side." },
      ),
      build.series(
        4,
        [
          build.member(exercise("jumping-jack"), { duration: seconds(45) }),
          build.member(exercise("reverse-lunge"), { repetitions: reps(16) }, "Eight on each leg."),
          build.member(exercise("shadowboxing"), { duration: minutes(1) }),
        ],
        { recovery: minutes(1) },
      ),
      build.rest(minutes(2)),
      build.series(
        4,
        [
          build.member(
            exercise("skater-jump"),
            { repetitions: reps(16) },
            "Count every jump, both sides together.",
          ),
          build.member(exercise("mountain-climber"), { duration: seconds(30) }),
          build.member(exercise("high-knees"), { duration: seconds(30) }),
        ],
        { recovery: minutes(1) },
      ),
      build.rest(minutes(2)),
      build.series(
        4,
        [
          build.member(
            exercise("burpee"),
            { repetitions: reps(8) },
            "Step back instead of jumping if you like.",
          ),
          build.member(exercise("bodyweight-squat"), { repetitions: reps(12) }),
          build.member(exercise("plank"), { hold: seconds(45) }),
        ],
        { recovery: minutes(1) },
      ),
      build.exercise(exercise("downward-facing-dog"), 1, { hold: minutes(1) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
];
