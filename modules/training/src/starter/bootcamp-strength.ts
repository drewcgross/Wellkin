import { RoutineLevel } from "../routine/routine-document.ts";
import { inReserve, minutes, reps, seconds } from "../seed/routine-steps.ts";
import { ARM_CIRCLES, COOLDOWN, PULL_UP_HELP, PUSH_UP_HELP, WARM_UP } from "./notes.ts";
import type { StarterRoutine } from "./starter.ts";

/** Home strength bootcamp's dumbbell and pull-up routines. */
export const BOOTCAMP_STRENGTH: readonly StarterRoutine[] = [
  {
    key: "legs-and-back",
    name: "Legs and back",
    level: RoutineLevel.Intermediate,
    description: "Squats, lunges and hinges paired with pulls, then calves and a wall sit.",
    note: "Your grip works in the first three pairs. Put the dumbbells down between exercises.",
    steps: (build, exercise) => [
      build.warmUp(minutes(8), "March on the spot, then add easy squats and hip circles."),
      build.exercise(exercise("side-to-side-leg-swing"), 1, { repetitions: reps(12) }),
      build.series(
        4,
        [
          build.member(exercise("goblet-squat"), {
            repetitions: reps(10, 14),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("pull-up"), { repetitions: reps(6, 10) }, PULL_UP_HELP),
        ],
        { recovery: seconds(90) },
      ),
      build.series(
        4,
        [
          build.member(
            exercise("dumbbell-walking-lunge"),
            { repetitions: reps(16), "reps-in-reserve": inReserve(2) },
            "Eight steps on each leg.",
          ),
          build.member(exercise("dumbbell-bent-over-row"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(90) },
      ),
      build.series(
        3,
        [
          build.member(exercise("dumbbell-romanian-deadlift"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("chin-up"), { repetitions: reps(6, 10) }),
        ],
        { recovery: seconds(90) },
      ),
      build.series(
        3,
        [
          build.member(
            exercise("single-leg-calf-raise"),
            { repetitions: reps(12) },
            "Rest a hand on a wall for balance.",
          ),
          build.member(exercise("wall-sit"), { hold: seconds(45) }),
        ],
        { recovery: seconds(45) },
      ),
      build.exercise(exercise("standing-hamstring-stretch"), 1, { hold: minutes(1) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "chest-shoulders-and-triceps",
    name: "Chest, shoulders and triceps",
    level: RoutineLevel.Intermediate,
    description: "Two presses on their own, then three pairs for chest, shoulders and triceps.",
    note: "Take the full recovery on the first two exercises, where the dumbbells are heaviest.",
    steps: (build, exercise) => [
      build.warmUp(minutes(8), WARM_UP),
      build.exercise(exercise("arm-circles"), 1, { repetitions: reps(20) }, { note: ARM_CIRCLES }),
      build.exercise(
        exercise("dumbbell-floor-press"),
        4,
        { repetitions: reps(8, 12), "reps-in-reserve": inReserve(2) },
        { recovery: seconds(90) },
      ),
      build.exercise(
        exercise("dumbbell-shoulder-press"),
        4,
        { repetitions: reps(8, 12), "reps-in-reserve": inReserve(2) },
        { recovery: seconds(90) },
      ),
      build.series(
        4,
        [
          build.member(exercise("wide-push-up"), { repetitions: reps(12) }),
          build.member(exercise("dumbbell-lateral-raise"), {
            repetitions: reps(12),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        3,
        [
          build.member(exercise("overhead-dumbbell-triceps-extension"), {
            repetitions: reps(10),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("dumbbell-front-raise"), {
            repetitions: reps(10),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        3,
        [
          build.member(exercise("diamond-push-up"), { repetitions: reps(10) }, PUSH_UP_HELP),
          build.member(exercise("dumbbell-triceps-kickback"), {
            repetitions: reps(12),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(75) },
      ),
      build.exercise(exercise("doorway-chest-stretch"), 1, { hold: minutes(1) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "back-and-biceps",
    name: "Back and biceps",
    level: RoutineLevel.Intermediate,
    description: "Pull-ups and rows while you're fresh, then curls.",
    note: "Start each pull-up and chin-up by drawing your shoulder blades down, before your arms bend.",
    steps: (build, exercise) => [
      build.warmUp(minutes(8), WARM_UP),
      build.exercise(exercise("arm-circles"), 1, { repetitions: reps(20) }, { note: ARM_CIRCLES }),
      build.exercise(
        exercise("pull-up"),
        4,
        { repetitions: reps(6, 10) },
        { recovery: seconds(90), note: PULL_UP_HELP },
      ),
      build.exercise(
        exercise("dumbbell-bent-over-row"),
        4,
        { repetitions: reps(8, 12), "reps-in-reserve": inReserve(2) },
        { recovery: seconds(90) },
      ),
      build.series(
        4,
        [
          build.member(exercise("chin-up"), { repetitions: reps(6, 10) }, PULL_UP_HELP),
          build.member(
            exercise("dumbbell-reverse-fly"),
            { repetitions: reps(12), "reps-in-reserve": inReserve(2) },
            "Go light and move slowly.",
          ),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        4,
        [
          build.member(exercise("dumbbell-curl"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("dumbbell-shrug"), {
            repetitions: reps(12),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(75) },
      ),
      build.exercise(
        exercise("hammer-curl"),
        3,
        { repetitions: reps(10), "reps-in-reserve": inReserve(2) },
        { recovery: minutes(1) },
      ),
      build.exercise(exercise("dead-hang"), 2, { hold: seconds(30) }, { recovery: minutes(1) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "shoulders-and-arms",
    name: "Shoulders and arms",
    level: RoutineLevel.Intermediate,
    description: "Presses, curls and triceps work in three circuits.",
    note: "Keep two sizes of dumbbell close by: heavier for presses and curls, lighter for raises and kickbacks.",
    steps: (build, exercise) => [
      build.warmUp(minutes(8), WARM_UP),
      build.exercise(exercise("arm-circles"), 1, { repetitions: reps(20) }, { note: ARM_CIRCLES }),
      build.series(
        4,
        [
          build.member(exercise("dumbbell-shoulder-press"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("dumbbell-curl"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("overhead-dumbbell-triceps-extension"), {
            repetitions: reps(10),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        4,
        [
          build.member(exercise("dumbbell-lateral-raise"), {
            repetitions: reps(12),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("hammer-curl"), {
            repetitions: reps(10),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("dumbbell-triceps-kickback"), {
            repetitions: reps(12),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(75) },
      ),
      build.series(
        4,
        [
          build.member(exercise("dumbbell-upright-row"), {
            repetitions: reps(10),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("chin-up"), { repetitions: reps(6, 10) }, PULL_UP_HELP),
          build.member(exercise("diamond-push-up"), { repetitions: reps(10) }, PUSH_UP_HELP),
        ],
        { recovery: seconds(75) },
      ),
      build.exercise(exercise("overhead-triceps-stretch"), 1, { hold: seconds(45) }),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
  {
    key: "chest-and-back",
    name: "Chest and back",
    level: RoutineLevel.Intermediate,
    description:
      "Push-ups, pull-ups and dumbbells in pairs, so your chest rests while your back works.",
    note: "Pick dumbbells that leave about two repetitions in reserve. Go lighter if your last rounds fall short.",
    steps: (build, exercise) => [
      build.warmUp(minutes(8), WARM_UP),
      build.exercise(exercise("arm-circles"), 1, { repetitions: reps(20) }, { note: ARM_CIRCLES }),
      build.series(
        4,
        [
          build.member(exercise("push-up"), { repetitions: reps(12) }, PUSH_UP_HELP),
          build.member(exercise("pull-up"), { repetitions: reps(6, 10) }, PULL_UP_HELP),
        ],
        { recovery: seconds(90) },
      ),
      build.series(
        4,
        [
          build.member(exercise("dumbbell-floor-press"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
          build.member(exercise("dumbbell-bent-over-row"), {
            repetitions: reps(8, 12),
            "reps-in-reserve": inReserve(2),
          }),
        ],
        { recovery: seconds(90) },
      ),
      build.series(
        4,
        [
          build.member(exercise("wide-push-up"), { repetitions: reps(12) }),
          build.member(exercise("chin-up"), { repetitions: reps(6, 10) }, PULL_UP_HELP),
        ],
        { recovery: seconds(90) },
      ),
      build.series(
        4,
        [
          build.member(exercise("diamond-push-up"), { repetitions: reps(10) }, PUSH_UP_HELP),
          build.member(
            exercise("dumbbell-reverse-fly"),
            { repetitions: reps(12), "reps-in-reserve": inReserve(2) },
            "Go light and move slowly.",
          ),
        ],
        { recovery: minutes(1) },
      ),
      build.cooldown(minutes(6), COOLDOWN),
    ],
  },
];
