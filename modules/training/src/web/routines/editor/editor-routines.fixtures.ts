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
import { CARDIO_EX, EX, LONG, usedExercise } from "./story-library.fixtures.ts";

// The routines the editor's boards draw, one per state.

const define = (facts: StoryRoutineFacts) => routineOf(usedExercise, facts);
const pounds = (value: number) => kilograms(value * 0.453_592_37);
const miles = (value: number) => meters(value * 1609.344);
const secondsPerMile = (low: number, high: number) =>
  secondsPerKilometer(low / 1.609_344, high / 1.609_344);

const superset = (recovery = seconds(90)) =>
  build.series(
    3,
    [
      build.member(EX.benchPress.id, { repetitions: reps(8), load: kilograms(60) }),
      build.member(EX.bentOverRow.id, { repetitions: reps(8), load: kilograms(50) }),
    ],
    { recovery },
  );

const squatSets = () =>
  build.exerciseBySet(EX.backSquat.id, [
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
    build.set({ repetitions: toFailure, load: kilograms(70) }),
  ]);

/** Every kind of step: a superset, sets of their own, and what stands between them. */
export const SUPERSET = define({
  name: "Upper body superset",
  steps: [
    build.warmUp(minutes(5)),
    superset(),
    build.rest(minutes(2, 3)),
    squatSets(),
    build.rest(minutes(2)),
    build.exercise(EX.pushUp.id, 1, { repetitions: toFailure }),
    build.instruction("Put the bar away before the cooldown."),
    build.cooldown(minutes(5)),
  ],
});

/** One exercise, its sets the same. */
export const PUSH_UPS = define({
  name: "Upper body superset",
  steps: [
    build.warmUp(minutes(5)),
    build.exercise(EX.pushUp.id, 3, { repetitions: reps(12) }, { recovery: minutes(1) }),
    build.cooldown(minutes(5)),
  ],
});

/** A name, and nothing else yet. */
export const EMPTY = define({ name: "Leg day", steps: [] });

/** A series with no exercises and an instruction with no words. */
export const INCOMPLETE = define({
  name: "Hill sprints",
  steps: [
    build.warmUp(minutes(10)),
    build.series(4, [], { recovery: seconds(90) }),
    build.instruction(),
    build.cooldown(),
  ],
});

/** Repetitions each held for a time, beside a load. */
export const HELD_REPS = define({
  name: "Tempo squats",
  steps: [
    build.exerciseBySet(EX.gobletSquat.id, [
      build.set(
        { repetitions: reps(8), hold: seconds(3), load: kilograms(22.5) },
        { recovery: minutes(1) },
      ),
      build.set({ repetitions: reps(6), hold: seconds(5), load: kilograms(24) }),
    ]),
  ],
});

export const LONG_NAMES = define({
  name: "Physiotherapist-recommended shoulder and upper back rebuild, weeks 5 to 8",
  level: "beginner",
  description:
    "Weeks 5 to 8 of the shoulder plan: rebuild pressing strength and control through the upper back, three times a week.",
  note: "Stop and message your physiotherapist if pain lasts more than a day.",
  steps: [
    build.exerciseBySet(
      LONG.press.id,
      [
        build.set(
          { repetitions: reps(12), load: kilograms(6) },
          { warmUp: true, recovery: minutes(1) },
        ),
        build.set(
          { repetitions: reps(10), load: kilograms(12.5), "reps-in-reserve": inReserve(3) },
          { recovery: seconds(90, 120) },
        ),
        build.set(
          { repetitions: reps(10), load: kilograms(12.5), "reps-in-reserve": inReserve(3) },
          { recovery: seconds(90, 120) },
        ),
        build.set(
          { hold: seconds(45), load: kilograms(12.5) },
          {
            recovery: minutes(2, 3),
            note: "Hold the top position. Keep your ribs down and stop if the front of your shoulder pinches.",
          },
        ),
        build.set({ repetitions: toFailure, load: kilograms(10) }),
      ],
      { note: "Anchor the band at shoulder height." },
    ),
    build.series(
      3,
      [
        build.member(LONG.row.id, {
          repetitions: reps(12),
          load: kilograms(22.5),
          "reps-in-reserve": inReserve(2),
        }),
        build.member(LONG.splitSquat.id, {
          repetitions: reps(10),
          load: kilograms(12.5),
          "reps-in-reserve": inReserve(2),
        }),
      ],
      { recovery: seconds(90, 120) },
    ),
    build.instruction(
      "If your shoulder feels sore for more than a day after this session, repeat the previous week before adding load.",
    ),
  ],
});

/** Loads in pounds and distances in miles. */
export const IMPERIAL = define({
  name: "Strength and a track session",
  steps: [
    build.warmUp(minutes(5)),
    build.series(
      3,
      [
        build.member(EX.benchPress.id, { repetitions: reps(8), load: pounds(135) }),
        build.member(EX.bentOverRow.id, { repetitions: reps(8), load: pounds(115) }),
      ],
      { recovery: seconds(90) },
    ),
    build.exercise(
      EX.gobletSquat.id,
      3,
      { repetitions: reps(10), load: pounds(35), "reps-in-reserve": inReserve(2) },
      { recovery: seconds(90) },
    ),
    build.exercise(EX.run.id, 1, { distance: miles(3), pace: secondsPerMile(570, 600) }),
    build.series(4, [
      build.member(EX.trackRun.id, { distance: meters(400), pace: secondsPerMile(435, 480) }),
      build.member(EX.walk.id, { duration: seconds(90) }),
    ]),
    build.cooldown(minutes(5)),
  ],
});

/** One hike, with a distance. */
export const HIKE = define({
  name: "Saturday hike",
  steps: [build.exercise(CARDIO_EX.hike.id, 1, { distance: meters(12_000) })],
});

/** Cardio with a pace alone, by duration, and in sets by distance. */
export const RUN_ROW_SWIM = define({
  name: "Run, row and swim",
  steps: [
    build.warmUp(minutes(5)),
    build.exercise(CARDIO_EX.easyRun.id, 1, { pace: secondsPerKilometer(360) }),
    build.exercise(CARDIO_EX.rowing.id, 1, { duration: minutes(20) }),
    build.exercise(
      CARDIO_EX.swim.id,
      4,
      { distance: meters(100), pace: secondsPerKilometer(1100, 1200) },
      { recovery: seconds(30) },
    ),
    build.cooldown(minutes(5)),
  ],
});

/** Every kind of step between exercises, with the longest things written in them. */
export const SUPPORTING = define({
  name: "Between exercises",
  steps: [
    build.warmUp(minutes(10, 15), "Easy on the rowing machine, then two rounds of leg swings."),
    build.exercise(EX.pushUp.id, 3, { repetitions: reps(12) }),
    build.rest(seconds(630, 750)),
    build.instruction(
      "Put the bar away, then move the bench over to the rack before you start the next exercise.",
    ),
    build.cooldown(),
  ],
});
