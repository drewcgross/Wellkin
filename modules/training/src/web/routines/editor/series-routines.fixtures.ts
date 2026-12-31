import {
  inReserve,
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
  toFailure,
} from "../../../seed/routine-steps.ts";
import { build, routineOf, type StoryRoutineFacts } from "../story-routine.fixtures.ts";
import { EX, LONG, SERIES_EX, usedExercise } from "./story-library.fixtures.ts";

// The routines the editor's boards of series draw, and those its series are changed in.

const define = (facts: StoryRoutineFacts) => routineOf(usedExercise, facts);

const strength = (repetitions: number, load: number, left?: number) => ({
  repetitions: reps(repetitions),
  load: kilograms(load),
  ...(left !== undefined && { "reps-in-reserve": inReserve(left) }),
});

/** Two supersets and a series of five. */
export const PUSH_PULL = define({
  name: "Push, pull and a finisher",
  steps: [
    build.warmUp(minutes(5)),
    build.series(
      3,
      [
        build.member(SERIES_EX.dumbbellBench.id, strength(10, 22.5, 2)),
        build.member(SERIES_EX.cableRow.id, strength(10, 40, 2)),
      ],
      { recovery: seconds(90) },
    ),
    build.rest(minutes(2)),
    build.series(
      3,
      [
        build.member(SERIES_EX.shoulderPress.id, strength(8, 16, 2)),
        build.member(SERIES_EX.pullUp.id, {
          repetitions: reps(6),
          "reps-in-reserve": inReserve(1),
        }),
      ],
      { recovery: minutes(1) },
    ),
    build.rest(minutes(2, 3)),
    build.series(
      4,
      [
        build.member(EX.pushUp.id, { repetitions: reps(12) }),
        build.member(SERIES_EX.bodyweightSquat.id, { repetitions: reps(20) }),
        build.member(SERIES_EX.mountainClimber.id, { hold: seconds(30) }),
        build.member(EX.plank.id, { hold: seconds(45) }),
        build.member(SERIES_EX.jumpingJack.id, { repetitions: reps(40) }),
      ],
      { recovery: minutes(2) },
    ),
    build.exerciseBySet(EX.hipThrust.id, [
      build.set(strength(10, 40), { warmUp: true, recovery: minutes(2) }),
      build.set(strength(8, 80, 2), { recovery: minutes(2) }),
      build.set(strength(8, 80, 2), {
        recovery: minutes(2),
        note: "Pause at the top.",
      }),
      build.set(strength(8, 80, 2)),
    ]),
    build.cooldown(minutes(5)),
  ],
});

/** A run and a walk by turns, between two runs of their own. */
export const INTERVALS = define({
  name: "Run/walk intervals",
  level: "beginner",
  steps: [
    build.warmUp(minutes(5, 10), "Easy walk, building to a brisk pace."),
    build.exercise(EX.run.id, 1, { distance: meters(1000), pace: secondsPerKilometer(360, 390) }),
    build.series(6, [
      build.member(EX.run.id, { distance: meters(400), pace: secondsPerKilometer(270, 300) }),
      build.member(EX.walk.id, { duration: seconds(90) }),
    ]),
    build.exercise(EX.run.id, 1, {
      duration: minutes(12, 15),
      pace: secondsPerKilometer(330, 360),
    }),
    build.cooldown(minutes(5)),
  ],
});

/** A series of holds and repetitions on each side. */
export const MOBILITY = define({
  name: "Mobility and balance",
  steps: [
    build.series(
      2,
      [
        build.member(
          SERIES_EX.singleLegBalance.id,
          { hold: seconds(30) },
          "Hold a chair if you need it.",
        ),
        build.member(EX.hamstringStretch.id, { hold: seconds(45) }),
        build.member(EX.legSwing.id, { repetitions: reps(12) }),
      ],
      { recovery: seconds(30) },
    ),
    build.instruction(
      "Move slowly and keep breathing. Ease off if a stretch turns sharp, and take the easier version of a balance whenever you want it.",
    ),
    build.exercise(EX.deadHang.id, 3, { hold: seconds(20) }, { recovery: minutes(1) }),
    build.cooldown(minutes(3)),
  ],
});

/** One superset, with an exercise after it that could join it. */
export const UPPER_BODY = define({
  name: "Upper body superset",
  steps: [
    build.warmUp(minutes(5)),
    build.series(
      3,
      [
        build.member(EX.benchPress.id, strength(8, 60)),
        build.member(EX.bentOverRow.id, strength(8, 50)),
      ],
      { recovery: seconds(90) },
    ),
    build.rest(minutes(2, 3)),
    build.exercise(EX.pushUp.id, 1, { repetitions: toFailure }),
    build.cooldown(minutes(5)),
  ],
});

/** Supersets with an exercise that differs by round in each. */
export const BY_ROUND = define({
  name: "Upper body, heavier each round",
  steps: [
    build.series(
      3,
      [
        build.member(EX.benchPress.id, [strength(8, 60), strength(8, 60), strength(8, 65)]),
        build.member(SERIES_EX.pullUp.id, {
          repetitions: reps(6),
          "reps-in-reserve": inReserve(1),
        }),
      ],
      { recovery: seconds(90) },
    ),
    build.rest(minutes(2, 3)),
    build.series(
      3,
      [
        build.member(SERIES_EX.shoulderPress.id, [
          strength(10, 14),
          strength(10, 14),
          strength(8, 16, 1),
        ]),
        build.member(SERIES_EX.cableRow.id, strength(10, 40, 2)),
      ],
      { recovery: minutes(1) },
    ),
    build.cooldown(minutes(5)),
  ],
});

/** The longest names and values a series holds, and a rest and an instruction in it. */
export const LONG_SERIES = define({
  name: "Shoulder circuit",
  steps: [
    build.series(
      12,
      [
        build.member(
          LONG.press.id,
          Array.from({ length: 12 }, (_, round) => ({
            repetitions: reps(10, 12),
            load: kilograms(round < 11 ? 20 : 22.5, 25),
            "reps-in-reserve": inReserve(2, 3),
          })),
        ),
        build.rest(seconds(90, 120)),
        build.member(EX.run.id, {
          distance: meters(1000, 1200),
          pace: secondsPerKilometer(630, 750),
        }),
        build.instruction(
          "Put the band back on the hook, then set the bench up for the next round.",
        ),
      ],
      { recovery: seconds(630, 750) },
    ),
    build.exerciseBySet(EX.backSquat.id, [
      build.set(strength(5, 40), { warmUp: true, recovery: minutes(1) }),
      build.set(strength(5, 80), { recovery: minutes(2), note: "Pause at the bottom." }),
      build.set(strength(3, 90)),
    ]),
  ],
});

/** Every kind of target, in a series and out of one, to type what can't be used in. */
export const TO_BREAK = define({
  name: "Strength and a run",
  steps: [
    build.series(
      3,
      [
        build.member(EX.benchPress.id, strength(8, 60, 2)),
        build.member(EX.hamstringStretch.id, { hold: seconds(45) }),
      ],
      { recovery: seconds(90) },
    ),
    build.exercise(EX.backSquat.id, 4, strength(5, 80, 2), { recovery: minutes(2) }),
    build.exercise(EX.run.id, 1, { distance: meters(5000), pace: secondsPerKilometer(330, 360) }),
  ],
});

/** A series of more rounds than an exercise has sets, the last of them apart. */
export const MANY_ROUNDS = define({
  name: "Long intervals",
  steps: [
    build.series(60, [
      build.member(
        EX.run.id,
        Array.from({ length: 60 }, (_, round) => ({ distance: meters(round < 59 ? 200 : 400) })),
      ),
      build.member(EX.walk.id, { duration: seconds(30) }),
    ]),
  ],
});
