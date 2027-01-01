import { RoutineLevel } from "../routine/routine-document.ts";
import { minutes, reps, seconds } from "../seed/routine-steps.ts";
import type { StarterRoutine } from "./starter.ts";

/** Home strength bootcamp's stretching and yoga routines. */
export const BOOTCAMP_MOBILITY: readonly StarterRoutine[] = [
  {
    key: "stretching",
    name: "Stretching",
    level: RoutineLevel.Intermediate,
    description: "An unhurried hour that works from your neck to your calves.",
    note: "Ease into each stretch until you feel a gentle pull, and back off if it turns sharp.",
    steps: (build, exercise) => [
      build.warmUp(minutes(5), "Walk or march on the spot until you feel warm."),
      build.exercise(exercise("cat-cow"), 1, { repetitions: reps(12) }),
      build.exercise(exercise("neck-side-stretch"), 2, { hold: seconds(45) }),
      build.exercise(exercise("cross-body-shoulder-stretch"), 2, { hold: seconds(45) }),
      build.exercise(exercise("overhead-triceps-stretch"), 2, { hold: seconds(45) }),
      build.exercise(exercise("doorway-chest-stretch"), 2, { hold: minutes(1) }),
      build.exercise(exercise("open-book-stretch"), 2, { repetitions: reps(8) }),
      build.exercise(exercise("kneeling-hip-flexor-stretch"), 2, { hold: minutes(1) }),
      build.exercise(exercise("standing-quadriceps-stretch"), 2, { hold: minutes(1) }),
      build.exercise(exercise("seated-hamstring-stretch"), 2, { hold: minutes(1) }),
      build.exercise(exercise("triangle-pose"), 2, { hold: minutes(1) }),
      build.exercise(exercise("butterfly-stretch"), 2, { hold: minutes(1) }),
      build.exercise(exercise("pigeon-pose"), 2, { hold: minutes(1) }),
      build.exercise(exercise("standing-calf-stretch"), 2, { hold: minutes(1) }),
      build.exercise(exercise("downward-facing-dog"), 2, { hold: minutes(1) }),
      build.exercise(exercise("cobra-pose"), 2, { hold: minutes(1) }),
      build.exercise(exercise("supine-twist"), 2, { hold: minutes(1) }),
      build.exercise(exercise("childs-pose"), 1, { hold: minutes(2) }),
      build.cooldown(minutes(5), "Lie on your back and rest."),
    ],
  },
  {
    key: "yoga-and-balance",
    name: "Yoga and balance",
    level: RoutineLevel.Intermediate,
    description:
      "A long, steady practice: flowing poses first, then balances, then slow stretches on the floor.",
    note: "Move with your breath and come out of a pose whenever you need to. Keep a wall or chair in reach for the balances.",
    steps: (build, exercise) => [
      build.warmUp(minutes(5), "Sit or lie comfortably and breathe slowly."),
      build.exercise(exercise("cat-cow"), 1, { repetitions: reps(12) }),
      build.exercise(
        exercise("downward-facing-dog"),
        1,
        { hold: minutes(1) },
        { note: "Bend your knees as much as you like." },
      ),
      build.series(5, [
        build.member(exercise("downward-facing-dog"), { hold: seconds(45) }),
        build.member(exercise("plank"), { hold: seconds(30) }),
        build.member(exercise("cobra-pose"), { hold: seconds(30) }),
        build.member(exercise("childs-pose"), { hold: seconds(30) }),
      ]),
      build.series(4, [
        build.member(exercise("chair-pose"), { hold: seconds(45) }),
        build.member(exercise("warrior-i-pose"), { hold: seconds(45) }),
        build.member(exercise("warrior-ii-pose"), { hold: seconds(45) }),
        build.member(exercise("downward-facing-dog"), { hold: seconds(45) }),
      ]),
      build.series(5, [
        build.member(exercise("warrior-ii-pose"), { hold: seconds(45) }),
        build.member(exercise("triangle-pose"), { hold: seconds(45) }),
        build.member(exercise("downward-facing-dog"), { hold: seconds(45) }),
      ]),
      build.series(
        3,
        [
          build.member(exercise("tree-pose"), { hold: seconds(45) }),
          build.member(exercise("single-leg-hinge-reach"), { repetitions: reps(6) }),
          build.member(
            exercise("single-leg-stand"),
            { hold: seconds(45) },
            "Close your eyes for the last few seconds if you feel steady.",
          ),
        ],
        { recovery: seconds(30) },
      ),
      build.exercise(exercise("boat-pose"), 4, { hold: seconds(30) }, { recovery: seconds(30) }),
      build.exercise(exercise("glute-bridge"), 2, { hold: seconds(45) }, { recovery: seconds(30) }),
      build.exercise(exercise("pigeon-pose"), 1, { hold: seconds(90) }),
      build.exercise(exercise("butterfly-stretch"), 1, { hold: seconds(90) }),
      build.exercise(exercise("seated-hamstring-stretch"), 1, { hold: seconds(90) }),
      build.exercise(exercise("supine-twist"), 1, { hold: seconds(90) }),
      build.exercise(exercise("childs-pose"), 1, { hold: minutes(2) }),
      build.cooldown(minutes(5), "Lie on your back, let everything go and rest."),
    ],
  },
];
