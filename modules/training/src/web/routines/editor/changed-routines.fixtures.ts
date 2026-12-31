import { inReserve, kilograms, minutes, reps, seconds } from "../../../seed/routine-steps.ts";
import { build, routineOf } from "../story-routine.fixtures.ts";
import { EX, GONE_EX, SERIES_EX, usedExercise } from "./story-library.fixtures.ts";

// Routines whose exercises changed, retired or left the library after their steps were written.

/** As the boards draw it: a retired exercise, and in a superset one whose load counts otherwise. */
export const SPRING = routineOf(usedExercise, {
  name: "Full body, spring",
  adopted: { [EX.gobletSquat.id]: { loadBasis: "per_implement" } },
  steps: [
    build.exercise(
      GONE_EX.uprightRow.id,
      3,
      { repetitions: reps(10), load: kilograms(30) },
      { recovery: seconds(90) },
    ),
    build.series(
      3,
      [
        build.member(EX.gobletSquat.id, { repetitions: reps(12), load: kilograms(16) }),
        build.member(EX.pushUp.id, { repetitions: reps(12) }),
      ],
      { recovery: seconds(90) },
    ),
    build.exercise(EX.plank.id, 3, { hold: seconds(45) }, { recovery: minutes(1) }),
  ],
});

/** Every change at once, each in a series by round and in a step of its own. */
export const REWORKED = routineOf(usedExercise, {
  name: "Reworked",
  adopted: {
    // It recorded a setting then, and doesn't now.
    [EX.curl.id]: { performanceFields: ["repetitions", "setting", "reps-in-reserve"] },
    [SERIES_EX.pullUp.id]: {
      performanceFields: ["repetitions", "assistance"],
      laterality: "unilateral",
    },
  },
  steps: [
    build.exercise(EX.curl.id, 2, {
      repetitions: reps(10),
      setting: { kind: "text", text: "Blue band" },
      "reps-in-reserve": inReserve(2),
    }),
    build.series(3, [
      build.member(SERIES_EX.pullUp.id, [
        { repetitions: reps(8), assistance: kilograms(20) },
        { repetitions: reps(8), assistance: kilograms(25) },
        { repetitions: reps(6), assistance: kilograms(25) },
      ]),
      build.member(GONE_EX.removed.id, [
        { repetitions: reps(12), load: kilograms(10) },
        { repetitions: reps(10), load: kilograms(10) },
        { repetitions: reps(8), load: kilograms(10) },
      ]),
    ]),
  ],
});
