import type { TestContext } from "@wellkin/core/testing";
import { kilograms, meters, reps, stepBuilder, type StepInput } from "../../seed/routine-steps.ts";
import { deleteSeedExercise } from "../../seed/write-exercises.ts";
import { routineOutput } from "../routine-output.ts";

/** What `me` does with exercises of their own and the routines that use them, for tests on `ctx`. */
export function usedExercises(ctx: TestContext, me: string) {
  const build = stepBuilder(() => ctx.ids.next());
  const invoke = async (id: string, input: object, userId = me) => {
    const result = await ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
    if (!result.ok) throw new Error(JSON.stringify(result.error));
    return result.value;
  };
  const fields = ["repetitions", "load", "distance"];
  /** A series exercise that adopts version 1. */
  const member = (...of: Parameters<typeof build.member>) =>
    Object.assign(build.member(...of), { exerciseVersion: 1 });

  return {
    build,
    invoke,
    /** What each exercise records. */
    fields,
    /** An exercise of theirs, at version 1. */
    exercise: async (name: string) => {
      const id = ctx.ids.next();
      await invoke("modules.training.createExercise", { id, name, performanceFields: fields });
      return id;
    },
    change: (id: string, attributes: object) =>
      invoke("modules.training.editExercise", {
        id,
        name: "Changed",
        performanceFields: fields,
        expectedVersion: 1,
        ...attributes,
      }),
    retire: (id: string) => invoke("modules.training.retireExercise", { id, expectedVersion: 1 }),
    remove: (id: string) =>
      ctx.seed((tx) => deleteSeedExercise(tx, id, new Date("2026-02-01T08:00:00Z"))),
    /** The exercise on its own, then twice in a series. */
    steps: (exerciseId: string) => {
      const targets = { repetitions: reps(8, 12), load: kilograms(20), distance: meters(40) };
      return [
        { ...build.exercise(exerciseId, 3, targets), exerciseVersion: 1 },
        {
          ...build.series(2, []),
          steps: [
            member(exerciseId, targets),
            member(exerciseId, [targets, { load: kilograms(10) }]),
          ],
        },
      ] satisfies StepInput[];
    },
    routine: async (name: string, using: StepInput[], userId = me) =>
      routineOutput.parse(
        await invoke(
          "modules.training.createRoutine",
          { id: ctx.ids.next(), name, steps: using },
          userId,
        ),
      ),
  };
}
