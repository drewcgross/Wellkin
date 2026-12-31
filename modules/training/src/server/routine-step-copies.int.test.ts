import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { kilograms, meters, reps, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { deleteSeedExercise, writeSeedExercises } from "../seed/write-exercises.ts";
import { routineOutput } from "./routine-output.ts";

// What a step copied in the editor takes from the saved step it names.

const ctx = await createTestContext({ modules: [trainingServer] });
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const build = stepBuilder(() => ctx.ids.next());

const invoke = async (id: string, input: object, userId = me.id) => {
  const result = await ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
};
const FIELDS = ["repetitions", "load", "distance"];
/** An exercise of the user's, at version 1. */
async function exercise(name: string) {
  const id = ctx.ids.next();
  await invoke("modules.training.createExercise", { id, name, performanceFields: FIELDS });
  return id;
}
const change = (id: string, attributes: object) =>
  invoke("modules.training.editExercise", {
    id,
    name: "Changed",
    performanceFields: FIELDS,
    expectedVersion: 1,
    ...attributes,
  });
const retire = (id: string) =>
  invoke("modules.training.retireExercise", { id, expectedVersion: 1 });
const remove = (id: string) =>
  ctx.seed((tx) => deleteSeedExercise(tx, id, new Date("2026-02-01T08:00:00Z")));

/** A series exercise that adopts version 1. */
const member = (...of: Parameters<typeof build.member>) =>
  Object.assign(build.member(...of), { exerciseVersion: 1 });
const steps = (exerciseId: string) => {
  const targets = { repetitions: reps(8, 12), load: kilograms(20), distance: meters(40) };
  return [
    { ...build.exercise(exerciseId, 3, targets), exerciseVersion: 1 },
    {
      ...build.series(2, []),
      steps: [member(exerciseId, targets), member(exerciseId, [targets, { load: kilograms(10) }])],
    },
  ] satisfies StepInput[];
};
const routine = async (name: string, using: StepInput[], userId = me.id) =>
  routineOutput.parse(
    await invoke(
      "modules.training.createRoutine",
      { id: ctx.ids.next(), name, steps: using },
      userId,
    ),
  );

/** A step as it was read, without its meaning. */
const sentAgain = (step: object): StepInput =>
  JSON.parse(
    JSON.stringify(step, (key, value: unknown) => (key === "meaning" ? undefined : value)),
  );
const edit = (id: string, expectedVersion: number, using: StepInput[]) =>
  ctx.dispatcher.invoke(
    "modules.training.editRoutine",
    { id, name: "With copies", expectedVersion, steps: using },
    ctx.as.user(me.id),
  );
const saved = async (...of: Parameters<typeof edit>) => {
  const result = await edit(...of);
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return routineOutput.parse(result.value);
};
const copyOf = (step: StepInput): StepInput => {
  const id = ctx.ids.next();
  if (step.kind === "exercise") {
    const sets = step.sets.map((set) => ({ ...set, id: ctx.ids.next() }));
    return { ...step, id, sets, copiedFrom: step.id };
  }
  if (step.kind !== "series") return { ...step, id };
  const members = step.steps.map((each) =>
    each.kind === "exercise"
      ? { ...each, id: ctx.ids.next(), copiedFrom: each.id }
      : { ...each, id: ctx.ids.next() },
  );
  return { ...step, id, steps: members };
};
/** A routine of a step and a series whose exercise changed since, and how each is sent. */
const changed = async () => {
  const exerciseId = await exercise("Carry");
  const before = await routine("With a carry", steps(exerciseId));
  await change(exerciseId, { performanceFields: ["repetitions", "hold"] });
  const [step, series] = before.steps.map(sentAgain);
  if (!step || !series) throw new Error("Two steps were built");
  return { exerciseId, before, step, series };
};
const ADOPTED = { performanceFields: FIELDS, loadBasis: "total" };

const create = (step: StepInput) =>
  ctx.dispatcher.invoke(
    "modules.training.createRoutine",
    { id: ctx.ids.next(), name: "New", steps: [step] },
    ctx.as.user(me.id),
  );
/** What a save fails with when `step` needs the version its exercise was read at. */
const versionRequiredOn = (step: StepInput) => ({
  error: { details: { violations: [{ field: `${step.id}.exerciseVersion`, rule: "required" }] } },
});
/** One of Wellkin's exercises, which anyone's routine may use, at version 1. */
async function wellkinExercise(name: string) {
  const id = ctx.ids.next();
  const row = {
    id,
    ownerId: null,
    name,
    activity: "strength",
    equipment: { kind: "none" } as const,
    performanceFields: FIELDS,
  };
  await ctx.seed((tx) => writeSeedExercises(tx, [row], new Date("2026-02-01T08:00:00Z")));
  return id;
}

describe("a copy of a saved step", () => {
  test("keeps what that adopted, and its targets, though the exercise changed", async () => {
    const { before, step, series } = await changed();
    const after = await saved(before.id, 1, [step, copyOf(step), series, copyOf(series)]);
    expect(after.steps[1]).toMatchObject({
      meaning: ADOPTED,
      sets: [{ targets: { load: {} } }, {}, {}],
    });
    expect(after.steps[3]).toMatchObject({ steps: [{ meaning: ADOPTED }, { meaning: ADOPTED }] });
    // Saved again, a copy is a step like any other.
    const again = await saved(before.id, 2, after.steps.map(sentAgain));
    expect(again.steps).toEqual(after.steps);
  });

  test("keeps it when that step is removed, replaced or updated in the same save", async () => {
    const other = await exercise("Press");
    const becomes: ((exerciseId: string) => StepInput[])[] = [
      () => [],
      (exerciseId) => [{ ...build.exercise(exerciseId, 1), exerciseVersion: 2 }],
      () => [{ ...build.exercise(other, 1), exerciseVersion: 1 }],
    ];
    for (const now of becomes) {
      const { exerciseId, before, step } = await changed();
      const copy = copyOf(step);
      const original = now(exerciseId).map((each) => ({ ...each, id: step.id }));
      const after = await saved(before.id, 1, [...original, copy]);
      expect(after.steps.at(-1)).toMatchObject({ id: copy.id, meaning: ADOPTED });
    }
  });

  test("may be of a retired or removed exercise, which stays as it was", async () => {
    const [old, gone] = [await exercise("Old press"), await exercise("Gone")];
    const before = await routine("Both", [...steps(old), ...steps(gone)]);
    await retire(old);
    await remove(gone);
    const sent = before.steps.map(sentAgain);
    const after = await saved(before.id, 1, [...sent, ...sent.map(copyOf)]);
    expect(after.steps.slice(4)).toMatchObject([
      { meaning: ADOPTED },
      { steps: [{ meaning: ADOPTED }, { meaning: ADOPTED }] },
      { meaning: ADOPTED },
      { steps: [{ meaning: ADOPTED }, { meaning: ADOPTED }] },
    ]);
  });

  test("may adopt a retired exercise as it is now, as the step it is from may", async () => {
    const old = await exercise("Old press");
    const before = await routine("Retired since", steps(old));
    await retire(old);
    const [step] = before.steps.map(sentAgain);
    if (step?.kind !== "exercise") throw new Error("A step was built");
    const copy = { ...copyOf(step), exerciseVersion: 2 };
    expect(await saved(before.id, 1, [step, copy])).toMatchObject({ steps: [{}, { id: copy.id }] });
    const anew = { ...copyOf(step), copiedFrom: undefined, exerciseVersion: 2 };
    expect(await edit(before.id, 2, [step, anew])).toMatchObject({
      error: { details: { violations: [{ field: `${anew.id}.exerciseId`, rule: "retired" }] } },
    });
  });

  test("takes nothing from a step that isn't there, or is of another exercise", async () => {
    const { before, step } = await changed();
    const elsewhere = await routine("Another", steps(await exercise("Press")));
    const [foreign] = elsewhere.steps;
    const copy = copyOf(step);
    if (copy.kind !== "exercise" || !foreign) throw new Error("A step was copied");
    for (const copiedFrom of [ctx.ids.next(), foreign.id]) {
      expect(await edit(before.id, 1, [step, { ...copy, copiedFrom }])).toMatchObject({
        error: {
          details: { violations: [{ field: `${copy.id}.exerciseVersion`, rule: "required" }] },
        },
      });
    }
    const other = await exercise("Lunge");
    expect(await edit(before.id, 1, [step, { ...copy, exerciseId: other }])).toMatchObject({
      error: { code: "rule_violation" },
    });
  });

  test("takes nothing from another routine's step of the same exercise, whoever's it is", async () => {
    const { exerciseId, before, step } = await changed();
    // Saved since the change, so it means something else there.
    const later = await routine("Saved since", [
      { ...build.exercise(exerciseId, 1), exerciseVersion: 2 },
    ]);
    const mine = later.steps.map(sentAgain);
    const copy = copyOf(step);
    expect(await edit(later.id, 1, [...mine, copy])).toMatchObject(versionRequiredOn(copy));
    expect(await edit(before.id, 1, [step, copy])).toMatchObject({ ok: true });

    const shared = await wellkinExercise("Shared");
    const theirs = await routine("Theirs", steps(shared), someoneElse.id);
    const own = await routine("Mine", steps(await exercise("Press")));
    const [foreign] = theirs.steps.map(sentAgain);
    if (!foreign) throw new Error("A step was built");
    const taken = copyOf(foreign);
    expect(await edit(own.id, 1, [...own.steps.map(sentAgain), taken])).toMatchObject(
      versionRequiredOn(taken),
    );
  });

  test("takes nothing in a new routine, which has no saved step", async () => {
    const { step } = await changed();
    const copy = copyOf(step);
    expect(await create(copy)).toMatchObject(versionRequiredOn(copy));
    if (copy.kind !== "exercise") throw new Error("A step was copied");
    const { load: _load, distance: _distance, ...targets } = copy.sets[0]?.targets ?? {};
    const now = { ...copy, sets: [build.set(targets)], exerciseVersion: 2 };
    expect(await create(now)).toMatchObject({
      ok: true,
      value: { steps: [{ meaning: { performanceFields: ["repetitions", "hold"] } }] },
    });
  });

  test("is read back without the step it came from", async () => {
    const { before, step, series } = await changed();
    await saved(before.id, 1, [step, copyOf(step), series, copyOf(series)]);
    const read = JSON.stringify(await invoke("modules.training.getRoutine", { id: before.id }));
    expect(read).toContain("exerciseId");
    expect(read).not.toContain("copiedFrom");
  });

  test("a meaning sent with it is refused", async () => {
    const { before, step } = await changed();
    const forged = { ...copyOf(step), meaning: ADOPTED };
    expect(await edit(before.id, 1, [step, forged])).toMatchObject({ ok: false });
  });
});
