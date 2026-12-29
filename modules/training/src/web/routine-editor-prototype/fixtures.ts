/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The routines the boards draw, one per state.
import { EX } from "./exercises.ts";
import {
  blankPrescription,
  exerciseStep,
  instruction,
  member,
  type Prescription,
  type Routine,
  type Step,
  series,
  supporting,
  workSet,
} from "./model.ts";

export { EX };

const p = (init: Partial<Prescription>): Prescription => ({ ...blankPrescription(), ...init });
const routine = (name: string, steps: Step[], init: Partial<Routine> = {}): Routine => ({
  id: "r1",
  name,
  level: "",
  description: null,
  note: null,
  steps,
  ...init,
});

const upperSuperset = () =>
  series(
    [
      member(EX.bench, { shared: p({ reps: "8", load: "60" }) }),
      member(EX.row, { shared: p({ reps: "8", load: "50" }) }),
    ],
    { rounds: "3", recovery: "1:30" },
  );

const squatSets = () =>
  exerciseStep(EX.backSquat, {
    sets: [
      workSet({ warmUp: true, reps: "5", load: "40", recovery: "1 min" }),
      workSet({ warmUp: true, reps: "3", load: "60", recovery: "1:30" }),
      workSet({
        reps: "5",
        load: "80",
        rir: "2",
        recovery: "2–3 min",
        note: "Pause for a second at the bottom.",
      }),
      workSet({ reps: "5", load: "80", rir: "2", recovery: "2–3 min" }),
      workSet({ target: "failure", load: "70" }),
    ],
  });

const pushUpToFailure = () =>
  exerciseStep(EX.pushUp, { setCount: "1", shared: p({ target: "failure" }) });

/** Main, Strength-390, Tablet, Laptop, Strength-320: the squat's sets open. */
export const main = () =>
  routine("Upper body superset", [
    supporting("warmUp", "5 min"),
    upperSuperset(),
    supporting("rest", "2–3 min"),
    squatSets(),
    supporting("rest", "2 min"),
    pushUpToFailure(),
    instruction("Put the bar away before the cooldown."),
    supporting("cooldown", "5 min"),
  ]);

/** Reorder: as Main, with the squat's sets closed. */
export const reorder = main;

/** Move into, Move out: the superset, then Push-up. */
export const moveInto = () =>
  routine("Upper body superset", [
    supporting("warmUp", "5 min"),
    upperSuperset(),
    supporting("rest", "2–3 min"),
    pushUpToFailure(),
    supporting("cooldown", "5 min"),
  ]);

/** Undo: the squat just moved into the superset. */
export const undo = () => {
  const s = upperSuperset();
  s.members.push(member(EX.backSquat, { shared: p({ reps: "5", load: "80", rir: "2" }) }));
  return routine("Upper body superset", [
    supporting("warmUp", "5 min"),
    s,
    supporting("rest", "2 min"),
    pushUpToFailure(),
    instruction("Put the bar away before the cooldown."),
    supporting("cooldown", "5 min"),
  ]);
};

/** Save bar: one exercise. */
export const saveBar = () =>
  routine("Upper body superset", [
    supporting("warmUp", "5 min"),
    exerciseStep(EX.pushUp, { setCount: "3", shared: p({ reps: "12" }), recovery: "1 min" }),
    supporting("cooldown", "5 min"),
  ]);

export const intervals = () =>
  routine(
    "Run/walk intervals",
    [
      supporting("warmUp", "5–10 min", "Easy walk, building to a brisk pace."),
      exerciseStep(EX.run, { shared: p({ distance: "1", pace: "6:00–6:30" }) }),
      series(
        [
          member(EX.run, { shared: p({ distance: "400", pace: "4:30–5:00" }) }),
          member(EX.walk, { goBy: "duration", shared: p({ duration: "1:30" }) }),
        ],
        { rounds: "6" },
      ),
      exerciseStep(EX.run, {
        goBy: "duration",
        shared: p({ duration: "12–15 min", pace: "5:30–6:00" }),
      }),
      supporting("cooldown", "5 min"),
    ],
    { level: "beginner" },
  );

export const byRound = () =>
  routine("Upper body, heavier each round", [
    series(
      [
        member(EX.bench, {
          byRound: [
            p({ reps: "8", load: "60" }),
            p({ reps: "8", load: "60" }),
            p({ reps: "8", load: "65" }),
          ],
        }),
        member(EX.pullUp, { shared: p({ reps: "6", rir: "1" }) }),
      ],
      { rounds: "3", recovery: "1:30" },
    ),
    supporting("rest", "2–3 min"),
    series(
      [
        member(EX.shoulderPress, {
          byRound: [
            p({ reps: "10", load: "14" }),
            p({ reps: "10", load: "14" }),
            p({ reps: "8", load: "16", rir: "1" }),
          ],
        }),
        member(EX.cableRow, { shared: p({ reps: "10", load: "40", rir: "2" }) }),
      ],
      { rounds: "3", recovery: "1 min" },
    ),
    supporting("cooldown", "5 min"),
  ]);

export const supersetCircuit = () =>
  routine("Push, pull and a finisher", [
    supporting("warmUp", "5 min"),
    series(
      [
        member(EX.dbBench, { shared: p({ reps: "10", load: "22.5", rir: "2" }) }),
        member(EX.cableRow, { shared: p({ reps: "10", load: "40", rir: "2" }) }),
      ],
      { recovery: "1:30" },
    ),
    supporting("rest", "2 min"),
    series(
      [
        member(EX.shoulderPress, { shared: p({ reps: "8", load: "16", rir: "2" }) }),
        member(EX.pullUp, { shared: p({ reps: "6", rir: "1" }) }),
      ],
      { recovery: "1 min" },
    ),
    supporting("rest", "2–3 min"),
    series(
      [
        member(EX.pushUp, { shared: p({ reps: "12" }) }),
        member(EX.squat, { shared: p({ reps: "20" }) }),
        member(EX.climber, { shared: p({ target: "time", time: "0:30" }) }),
        member(EX.plank, { shared: p({ target: "time", time: "0:45" }) }),
        member(EX.jack, { shared: p({ reps: "40" }) }),
      ],
      { rounds: "4", recovery: "2 min" },
    ),
    exerciseStep(EX.hipThrust, {
      sets: [
        workSet({ warmUp: true, reps: "10", load: "40", recovery: "2 min" }),
        workSet({
          reps: "8",
          load: "80",
          rir: "2",
          recovery: "2 min",
          note: "Drive through the heels.",
        }),
        workSet({ reps: "8", load: "80", rir: "2", recovery: "2 min" }),
        workSet({ reps: "8", load: "80", rir: "2" }),
      ],
    }),
    supporting("cooldown", "5 min"),
  ]);

export const mobility = () =>
  routine("Mobility and balance", [
    series(
      [
        member(EX.balance, {
          shared: p({ target: "time", time: "0:30" }),
          note: "Hold a chair if you need it.",
        }),
        member(EX.hamstring, { shared: p({ target: "time", time: "0:45" }) }),
        member(EX.legSwing, { shared: p({ reps: "12" }) }),
      ],
      { rounds: "2", recovery: "0:30" },
    ),
    instruction(
      "Move slowly and keep breathing. Ease off if a stretch turns sharp, and take the easier version of a balance whenever you want it.",
    ),
    exerciseStep(EX.deadHang, {
      setCount: "3",
      shared: p({ target: "time", time: "0:20" }),
      recovery: "1 min",
    }),
    supporting("cooldown", "3 min"),
  ]);

export const hike = () =>
  routine("Saturday hike", [exerciseStep(EX.hike, { shared: p({ distance: "12" }) })]);

export const targetSwim = () =>
  routine("Run, row and swim", [
    supporting("warmUp", "5 min"),
    exerciseStep(EX.easyRun, { shared: p({ pace: "6:00" }) }),
    exerciseStep(EX.rowing, { goBy: "duration", shared: p({ duration: "20 min" }) }),
    exerciseStep(EX.swim, {
      sets: [1, 2, 3, 4].map((n) =>
        workSet({ distance: "100", pace: "1:50–2:00", recovery: n < 4 ? "0:30" : "" }),
      ),
    }),
    supporting("cooldown", "5 min"),
  ]);

export const imperial = () =>
  routine("Strength and a track session", [
    supporting("warmUp", "5 min"),
    series(
      [
        member(EX.bench, { shared: p({ reps: "8", load: "135" }) }),
        member(EX.row, { shared: p({ reps: "8", load: "115" }) }),
      ],
      { recovery: "1:30" },
    ),
    {
      ...exerciseStep(EX.gobletSquat, {
        shared: p({ reps: "10", load: "35", rir: "2" }),
        recovery: "1:30",
      }),
      exercise: { ...EX.gobletSquat, status: undefined },
    },
    exerciseStep(EX.run, { shared: p({ distance: "3", pace: "9:30–10:00" }) }),
    series(
      [
        member(EX.trackRun, { shared: p({ distance: "400", pace: "7:15–8:00" }) }),
        member(EX.walk, { goBy: "duration", shared: p({ duration: "1:30" }) }),
      ],
      { rounds: "4" },
    ),
    supporting("cooldown", "5 min"),
  ]);

export const longNames = () =>
  routine(
    "Physiotherapist-recommended shoulder and upper back rebuild, weeks 5 to 8",
    [
      exerciseStep(EX.longPress, {
        note: "Anchor the band at shoulder height.",
        sets: [
          workSet({ warmUp: true, reps: "12", load: "6", recovery: "1 min" }),
          workSet({ reps: "10", load: "12.5", rir: "3", recovery: "1:30–2:00" }),
          workSet({ reps: "10", load: "12.5", rir: "3", recovery: "1:30–2:00" }),
          workSet({
            target: "time",
            time: "0:45",
            load: "12.5",
            recovery: "2–3 min",
            note: "Hold the top position. Keep your ribs down and stop if the front of your shoulder pinches.",
          }),
          workSet({ target: "failure", load: "10" }),
        ],
      }),
      series(
        [
          member(EX.longRow, { shared: p({ reps: "12", load: "22.5", rir: "2" }) }),
          member(EX.longSplit, { shared: p({ reps: "10", load: "12.5", rir: "2" }) }),
        ],
        { recovery: "1:30–2:00" },
      ),
      instruction(
        "If your shoulder feels sore for more than a day after this session, repeat the previous week before adding load.",
      ),
    ],
    {
      level: "beginner",
      description:
        "Weeks 5 to 8 of the shoulder plan: rebuild pressing strength and control through the upper back, three times a week.",
      note: "Stop and message your physiotherapist if pain lasts more than a day.",
    },
  );

export const empty = () => routine("Leg day", []);

export const incomplete = () =>
  routine("Hill sprints", [
    supporting("warmUp", "10 min"),
    series([], { rounds: "4", recovery: "1:30" }),
    instruction(""),
    supporting("cooldown"),
  ]);

export const invalid = () => {
  const r = moveInto();
  const rest = r.steps[2];
  if (rest?.kind === "rest") rest.duration = "1:75";
  return { ...r, name: "" };
};

export const retiredUpdated = () =>
  routine("Full body, spring", [
    exerciseStep(EX.uprightRow, {
      setCount: "3",
      shared: p({ reps: "10", load: "30" }),
      recovery: "1:30",
    }),
    series(
      [
        member(EX.gobletSquat, { shared: p({ reps: "12", load: "16" }) }),
        member(EX.pushUp, { shared: p({ reps: "12" }) }),
      ],
      { recovery: "1:30" },
    ),
    exerciseStep(EX.plank, {
      setCount: "3",
      shared: p({ target: "time", time: "0:45" }),
      recovery: "1 min",
    }),
  ]);
