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
