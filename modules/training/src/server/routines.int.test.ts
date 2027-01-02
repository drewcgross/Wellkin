import { createTestContext } from "@wellkin/core/testing";
import { beforeAll, describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { minutes, reps, seconds, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { deleteSeedExercise, writeSeedExercises } from "../seed/write-exercises.ts";
import { deleteSeedRoutine, writeSeedRoutines } from "../seed/write-routines.ts";
import { STARTERS } from "../starter/catalogue.ts";
import { baselineId } from "./import-baseline.ts";
import { routineOutput, routineSummaryOutput } from "./routine-output.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const now = new Date("2026-02-01T08:00:00Z");
const build = stepBuilder(() => ctx.ids.next());

const exercise = (name: string, activity: string | null, primary: string[]) => ({
  id: ctx.ids.next(),
  // A private one may state no activity.
  ownerId: activity === null ? me.id : null,
  name,
  activity,
  muscleGroups: { primary, secondary: ["triceps"] },
  equipment: { kind: "none" } as const,
  performanceFields: ["repetitions"],
});
const press = exercise("Press", "strength", ["chest"]);
const squat = exercise("Squat", "strength", ["quadriceps", "glutes"]);
const crunch = exercise("Crunch", "strength", ["abdominals"]);
const deadlift = exercise("Deadlift", "strength", ["lower-back", "glutes", "hamstrings"]);
const thruster = exercise("Thruster", "strength", ["quadriceps", "shoulders"]);
const unnamed = exercise("No muscles", "strength", []);
const jog = exercise("Jog", "cardio", ["calves"]);
const stretch = exercise("Stretch", "mobility", ["hamstrings"]);
const drill = exercise("Drill", null, ["chest"]);

const step = ({ id }: { id: string }, sets = 3): StepInput =>
  build.exercise(id, sets, { repetitions: reps(5) });

/** Every migrate imports the starter routines too, so `list` leaves them out. */
const SHIPPED = new Set(STARTERS.routines.map(({ key }) => baselineId("routine", key)));
const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
async function list(userId = me.id) {
  const result = await invoke("modules.training.listRoutines", {}, userId);
  if (!result.ok) throw new Error(result.error.message);
  return z
    .object({ items: z.array(routineSummaryOutput) })
    .parse(result.value)
    .items.filter(({ id }) => !SHIPPED.has(id));
}
/** Tries to edit the routine `id` as `me`. */
const takeOver = (id: string) =>
  invoke("modules.training.editRoutine", { id, name: "Mine now", expectedVersion: 1 });
const seed = (routines: { name: string; ownerId: string | null; steps: StepInput[] }[]) => {
  const rows = routines.map((routine) => ({ ...routine, id: ctx.ids.next() }));
  return ctx.seed((tx) => writeSeedRoutines(tx, rows, now)).then(() => rows.map(({ id }) => id));
};

beforeAll(() =>
  ctx.seed((tx) =>
    writeSeedExercises(
      tx,
      [press, squat, crunch, deadlift, thruster, unnamed, jog, stretch, drill],
      now,
    ),
  ),
);

const mine = (name: string, steps: StepInput[]) => ({ name, ownerId: me.id, steps });

describe("listing routines", () => {
  test("groups them by what their exercises work, in the catalogue's order, then by name", async () => {
    await seed([
      mine("Not ready", []),
      mine("Mixed", [step(press), step(jog)]),
      mine("Mobility", [step(stretch)]),
      mine("Cardio", [step(jog), step(stretch)]),
      mine("Core", [step(crunch)]),
      // None are upper body, though fewer than two thirds are core or lower.
      mine("Core and legs", [step(crunch), step(squat)]),
      mine("Lower", [step(squat, 4), step(press, 2)]),
      mine("Upper b", [step(press, 4), step(squat, 2)]),
      // Six rounds of a series count six sets.
      mine("Upper a", [build.series(6, [build.member(press.id)]), step(squat, 3)]),
      mine("Full", [step(press), step(squat)]),
      // Warm-up sets don't count, so this is all lower body.
      mine("Lower with warm-up", [
        build.exerciseBySet(press.id, [build.set({}, { warmUp: true })]),
        step(squat, 1),
      ]),
      mine("No activity stated", [step(drill)]),
    ]);
    expect((await list()).map(({ name, group }) => [group, name])).toEqual([
      ["full_body", "Full"],
      ["upper_body", "No activity stated"],
      ["upper_body", "Upper a"],
      ["upper_body", "Upper b"],
      ["lower_body", "Lower"],
      ["lower_body", "Lower with warm-up"],
      ["core_and_hips", "Core"],
      ["core_and_hips", "Core and legs"],
      ["cardio", "Cardio"],
      ["mobility", "Mobility"],
      ["mixed", "Mixed"],
      ["not_ready", "Not ready"],
    ]);
    const mixed = (await list()).find(({ name }) => name === "Mixed");
    expect(mixed?.activityCategories.map(({ name }) => name)).toEqual(["Strength", "Cardio"]);
  });

  test("takes a region's share of the sets that work a muscle it knows, however many regions each works", async () => {
    await seed([
      // Every set is lower body, though every one works the lower back too.
      mine("Share: deadlifts", [step(deadlift)]),
      // Every set is upper body and lower body alike.
      mine("Share: thrusters", [step(thruster)]),
      // Four of six are upper body.
      mine("Share: mostly upper", [step(thruster, 1), step(press, 3), step(squat, 2)]),
      // Two of the two that name a muscle are lower body.
      mine("Share: muscles unsaid", [step(squat, 2), step(unnamed, 4)]),
    ]);
    const shares = (await list()).filter(({ name }) => name.startsWith("Share"));
    expect(shares.map(({ name, group }) => [name, group])).toEqual([
      ["Share: thrusters", "full_body"],
      ["Share: mostly upper", "upper_body"],
      ["Share: deadlifts", "lower_body"],
      ["Share: muscles unsaid", "lower_body"],
    ]);
  });

  test("shows Wellkin's to everyone and a private one only to its owner", async () => {
    await seed([
      { name: "Wellkin press", ownerId: null, steps: [step(press)] },
      { name: "Their press", ownerId: someoneElse.id, steps: [step(press)] },
    ]);
    const names = (await list()).map(({ name }) => name);
    expect(names).toContain("Wellkin press");
    expect(names).not.toContain("Their press");
    expect((await list(someoneElse.id)).map(({ name, origin }) => [name, origin])).toEqual([
      ["Their press", "private"],
      ["Wellkin press", "system"],
    ]);
  });
});

describe("opening a routine", () => {
  test("a Wellkin routine that isn't ready is left out of the list, but opens by its link", async () => {
    const [id = ""] = await seed([{ name: "Half built", ownerId: null, steps: [] }]);
    expect((await list()).map(({ name }) => name)).not.toContain("Half built");
    expect(await invoke("modules.training.getRoutine", { id })).toMatchObject({
      ok: true,
      value: { name: "Half built", origin: "system", ready: false },
    });
  });

  test("another user's, a removed one and one that never was are all not found", async () => {
    const [theirs = "", removed = ""] = await seed([
      { name: "Theirs", ownerId: someoneElse.id, steps: [] },
      { name: "Removed", ownerId: me.id, steps: [] },
    ]);
    await ctx.seed((tx) => deleteSeedRoutine(tx, removed, now));
    for (const id of [theirs, removed, ctx.ids.next()]) {
      expect(await invoke("modules.training.getRoutine", { id })).toMatchObject({
        ok: false,
        error: { code: "not_found" },
      });
    }
    expect(await takeOver(theirs)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("Wellkin's opens for a user, who can't edit it", async () => {
    const [id = ""] = await seed([{ name: "Wellkin's", ownerId: null, steps: [step(press)] }]);
    expect(await takeOver(id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await invoke("modules.training.getRoutine", { id })).toMatchObject({
      ok: true,
      value: { name: "Wellkin's", version: 1 },
    });
  });

  test("says what distance each exercise's pace is per, from what it is and not its name", async () => {
    const swim = {
      ...exercise("Laps", "cardio", []),
      familyId: baselineId("family", "swimming"),
      performanceFields: ["distance"],
    };
    const row = {
      ...exercise("Erg", "cardio", []),
      equipment: { kind: "needs", needs: [[baselineId("equipment", "rowing-machine")]] } as const,
      performanceFields: ["distance"],
    };
    await ctx.seed((tx) => writeSeedExercises(tx, [swim, row], now));
    const [id = ""] = await seed([
      {
        name: "Paces",
        ownerId: me.id,
        steps: [swim, row, jog].map((used) => build.exercise(used.id, 1)),
      },
    ]);
    const opened = await invoke("modules.training.getRoutine", { id });
    const { exercises } = routineOutput.parse(opened.ok ? opened.value : null);
    expect(exercises.map(({ name, paceBasis }) => [name, paceBasis])).toEqual([
      ["Laps", "100-meters-or-yards"],
      ["Erg", "500-meters"],
      ["Jog", "kilometer-or-mile"],
    ]);
  });

  test("gives of an exercise what reading that exercise alone gives, so adding it shows the same", async () => {
    const facts = {
      ownerId: me.id,
      performanceFields: ["distance", "load"],
    };
    const used = [
      {
        ...exercise("Lengths", "cardio", []),
        ...facts,
        familyId: baselineId("family", "swimming"),
      },
      {
        ...exercise("Rower", "cardio", []),
        ...facts,
        equipment: { kind: "needs", needs: [[baselineId("equipment", "rowing-machine")]] } as const,
      },
      { ...exercise("Carry", "strength", []), ...facts },
      { ...exercise("Unsaid", "strength", []), ...facts, activity: null },
    ];
    await ctx.seed((tx) => writeSeedExercises(tx, used, now));
    const [id = ""] = await seed([
      { name: "Alike", ownerId: me.id, steps: used.map((each) => build.exercise(each.id, 1)) },
    ]);
    const opened = await invoke("modules.training.getRoutine", { id });
    const { exercises } = routineOutput.parse(opened.ok ? opened.value : null);
    expect(exercises.map(({ activityKind, paceBasis }) => [activityKind, paceBasis])).toEqual([
      ["cardio", "100-meters-or-yards"],
      ["cardio", "500-meters"],
      ["strength", "kilometer-or-mile"],
      [null, "kilometer-or-mile"],
    ]);
    for (const { state: _, meaning, ...shared } of exercises) {
      const alone = await invoke("modules.training.getExercise", { id: shared.id });
      expect(alone).toMatchObject({ ok: true, value: { ...shared, ...meaning } });
    }
  });
});

const named = (id: string, name: string) => ({ id, name, retired: false });

describe("what a routine says about itself", () => {
  const bar = baselineId("equipment", "barbell");
  const bench = baselineId("equipment", "bench");
  const adjustable = baselineId("equipment", "adjustable-bench");
  const benchPress = {
    ...exercise("Bench press", "strength", ["chest", "triceps"]),
    muscleGroups: { primary: ["chest", "triceps"], secondary: ["shoulders"] },
    equipment: { kind: "needs", needs: [[bar], [bench, adjustable]] } as const,
  };
  const twist = {
    ...exercise("Twist", "strength", []),
    // Only a user's own may leave its equipment unsaid.
    ownerId: me.id,
    muscleGroups: { primary: [], secondary: [] },
    equipment: { kind: "unknown" } as const,
  };
  const equipmentNeeds = [
    { alternatives: [named(bar, "Barbell")], neededFor: [benchPress.id] },
    {
      alternatives: [named(bench, "Bench"), named(adjustable, "Adjustable bench")],
      neededFor: [benchPress.id],
    },
  ];
  const facts = {
    exerciseCount: 2,
    // 5 min, then 3 sets of 40 s with 2 breaks of 60 s, then 2 rounds of 25 s.
    time: {
      low: { value: 590_000, unit: "ms" },
      high: { value: 590_000, unit: "ms" },
      estimated: true,
    },
    muscles: {
      stretches: false,
      primary: [
        { id: "chest", sets: 3 },
        { id: "triceps", sets: 3 },
      ],
      primarySets: [{ ids: ["chest", "triceps"], sets: 3 }],
      secondary: ["shoulders"],
      unspecified: [twist.id],
      uncounted: [],
    },
    equipment: { needs: equipmentNeeds, unspecified: [twist.id] },
  };

  beforeAll(() => ctx.seed((tx) => writeSeedExercises(tx, [benchPress, twist], now)));

  const steps = () => [
    build.warmUp(minutes(5)),
    build.exercise(benchPress.id, 3, { repetitions: reps(8) }, { recovery: seconds(60) }),
    build.series(2, [build.member(twist.id, { repetitions: reps(5) })]),
  ];

  test("its time, muscles and equipment come with the list and with the routine alike", async () => {
    const [id = ""] = await seed([mine("Facts", steps())]);
    expect((await list()).find(({ name }) => name === "Facts")).toMatchObject(facts);
    expect(await invoke("modules.training.getRoutine", { id })).toMatchObject({
      ok: true,
      value: {
        ...facts,
        exercises: [
          {
            name: "Bench press",
            equipmentRequirement: {
              kind: "needs",
              needs: equipmentNeeds.map(({ alternatives }) => alternatives),
            },
          },
          { name: "Twist", equipmentRequirement: { kind: "unknown" } },
        ],
      },
    });
  });

  test("an exercise removed since says nothing: unknown, never none", async () => {
    const gone = exercise("Gone", "strength", ["chest"]);
    await ctx.seed((tx) => writeSeedExercises(tx, [gone], now));
    await seed([mine("With a removed exercise", [step(gone)])]);
    await ctx.seed((tx) => deleteSeedExercise(tx, gone.id, now));
    expect((await list()).find(({ name }) => name === "With a removed exercise")).toMatchObject({
      muscles: { primary: [], secondary: [], unspecified: [gone.id] },
      equipment: { needs: [], unspecified: [gone.id] },
    });
  });
});
