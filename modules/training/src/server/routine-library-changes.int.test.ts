import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { kilograms, meters, reps, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { deleteSeedExercise } from "../seed/write-exercises.ts";
import { routineOutput, routineSummaryOutput } from "./routine-output.ts";

// What becomes of a saved routine when the exercises it uses change, retire or leave the app.

const ctx = await createTestContext({ modules: [trainingServer] });
const me = await ctx.createUser();
const build = stepBuilder(() => ctx.ids.next());

const invoke = async (id: string, input: object) => {
  const result = await ctx.dispatcher.invoke(id, input, ctx.as.user(me.id));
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
const routine = async (name: string, using: StepInput[]) =>
  routineOutput.parse(
    await invoke("modules.training.createRoutine", { id: ctx.ids.next(), name, steps: using }),
  );
const open = async (id: string) =>
  routineOutput.parse(await invoke("modules.training.getRoutine", { id }));
const listed = async (id: string) =>
  z
    .object({ items: z.array(routineSummaryOutput) })
    .parse(await invoke("modules.training.listRoutines", {}))
    .items.find((item) => item.id === id);

describe("an exercise that changes", () => {
  test.each([
    ["what it records", { performanceFields: ["repetitions", "hold"] }],
    ["its sides", { laterality: "unilateral" }],
    ["what its load counts", { loadBasis: "per_implement" }],
    ["its distances", { distanceScale: "long" }],
  ])("never changes a saved routine: %s", async (_what, attributes) => {
    const id = await exercise("Carry");
    const saved = await routine("With a carry", steps(id));
    await change(id, attributes);
    const after = await open(saved.id);
    expect(after.steps).toEqual(saved.steps);
    expect(after.version).toBe(saved.version);
    // What it means now is beside the steps, to tell them apart.
    expect(after.exercises).toMatchObject([{ id, version: 2, meaning: attributes }]);
  });

  test("in its name and text alone still means what the steps adopted", async () => {
    const id = await exercise("Carry");
    const saved = await routine("With a carry", steps(id));
    await change(id, { name: "Farmer's walk", instructions: ["Walk tall."] });
    const [used] = (await open(saved.id)).exercises;
    expect(used?.name).toBe("Farmer's walk");
    expect(saved.steps).toMatchObject([{ meaning: used?.meaning }, {}]);
  });
});

describe("an exercise no longer offered", () => {
  test("retired, leaves the routine ready, and says so in the list and on its page", async () => {
    const [kept, old] = [await exercise("Press"), await exercise("Old press")];
    const plain = await routine("All current", steps(kept));
    const inSeries = await routine("One retired, in a series", [
      ...steps(kept),
      { ...build.series(2, []), steps: [{ ...build.member(old), exerciseVersion: 1 }] },
    ]);
    expect(await listed(inSeries.id)).toMatchObject({ hasRetiredExercise: false });
    await retire(old);
    for (const found of [await listed(inSeries.id), await open(inSeries.id)]) {
      expect(found).toMatchObject({ hasRetiredExercise: true, ready: true });
    }
    expect(await listed(plain.id)).toMatchObject({ hasRetiredExercise: false });
  });

  test("removed, leaves it readable but not ready, until its steps are gone", async () => {
    const [kept, gone] = [await exercise("Press"), await exercise("Gone")];
    const [alone, series] = steps(gone);
    if (!alone || !series) throw new Error("Two steps were built");
    const saved = await routine("One removed", [...steps(kept), alone, series]);
    await remove(gone);

    const after = await open(saved.id);
    expect(after).toMatchObject({ ready: false, hasRetiredExercise: false });
    expect(after.steps).toEqual(saved.steps);
    expect(after.exercises[1]).toMatchObject({ state: "removed", meaning: null, version: null });
    expect(await listed(saved.id)).toMatchObject({ ready: false, group: "not_ready" });

    const without = await invoke("modules.training.editRoutine", {
      id: saved.id,
      name: "None removed",
      expectedVersion: 1,
      steps: steps(kept),
    });
    expect(without).toMatchObject({ ready: true });
  });
});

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

  test("a meaning sent with it is refused", async () => {
    const { before, step } = await changed();
    const forged = { ...copyOf(step), meaning: ADOPTED };
    expect(await edit(before.id, 1, [step, forged])).toMatchObject({ ok: false });
  });
});
