import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { kilograms, reps, seconds, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { deleteSeedExercise, writeSeedExercises } from "../seed/write-exercises.ts";
import { deleteSeedRoutine, writeSeedRoutines } from "../seed/write-routines.ts";
import { type Routine, routineOutput } from "./routine-output.ts";
import { MAX_PRIVATE_ROUTINES } from "./routine-writes.ts";
import { routine } from "./schema.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const before = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const build = stepBuilder(() => ctx.ids.next());

const FIELDS = ["repetitions", "load"];
const press = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Press",
  activity: "strength",
  equipment: { kind: "none" } as const,
  performanceFields: FIELDS,
};
await ctx.seed((tx) => writeSeedExercises(tx, [press], before));

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const valueOf = (result: Awaited<ReturnType<typeof invoke>>) => {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
};
const open = async (id: string) =>
  routineOutput.parse(valueOf(await invoke("modules.training.getRoutine", { id })));
const copy = (source: string, { id = ctx.ids.next(), name = "A copy", userId = me.id } = {}) =>
  invoke("modules.training.copyRoutine", { id, source, name }, userId);
const copied = async (...of: Parameters<typeof copy>) =>
  routineOutput.parse(valueOf(await copy(...of)));

/** Everything a routine can prescribe, using `exerciseId`. */
const everything = (exerciseId: string): StepInput[] => [
  build.warmUp(seconds(300), "Easy"),
  {
    ...build.exerciseBySet(exerciseId, [
      build.set({ repetitions: reps(5) }, { warmUp: true }),
      build.set({ repetitions: reps(8, 12), load: kilograms(40) }, { recovery: seconds(90) }),
      build.set({ repetitions: reps(6), load: kilograms(50) }, { note: "Last one" }),
    ]),
    note: "Elbows in",
  },
  build.series(2, [
    build.member(exerciseId, [
      { repetitions: reps(10), load: kilograms(20) },
      { repetitions: reps(8), load: kilograms(25) },
    ]),
  ]),
];
async function seeded(name: string, ownerId: string | null, steps = everything(press.id)) {
  const id = ctx.ids.next();
  const about = { description: "For strength", level: "advanced", note: "Take your time" } as const;
  await ctx.seed((tx) => writeSeedRoutines(tx, [{ id, ownerId, name, steps, ...about }], before));
  return id;
}
const prescriptionOf = ({ description, level, note, steps, exercises }: Routine) => ({
  description,
  level,
  note,
  steps,
  exercises,
});

describe("copying a routine", () => {
  test.each([
    ["Wellkin's", null],
    ["the user's own", me.id],
  ])("%s gives a private one with all it prescribes, the same exercises", async (_whose, owner) => {
    const source = await open(await seeded("Press day", owner));
    const id = ctx.ids.next();
    expect(await copy(source.id, { id, name: "Press day (copy)" })).toMatchObject({
      ok: true,
      meta: { outcome: "created" },
    });
    const made = await open(id);
    expect(made).toMatchObject({ name: "Press day (copy)", origin: "private", retiredAt: null });
    expect(prescriptionOf(made)).toEqual(prescriptionOf(source));
    expect(source.steps).toHaveLength(3);
  });
});

const editSteps = async (id: string, expectedVersion: number, steps: StepInput[]) =>
  valueOf(
    await invoke("modules.training.editRoutine", { id, name: "Edited", steps, expectedVersion }),
  );
/** An exercise of the user's, at version 1, which later changes, retires or leaves the app. */
async function ownExercise() {
  const id = ctx.ids.next();
  valueOf(
    await invoke("modules.training.createExercise", { id, name: "Row", performanceFields: FIELDS }),
  );
  return id;
}

describe("a copy", () => {
  test("keeps what each exercise meant in the source, whatever became of it since", async () => {
    const exerciseId = await ownExercise();
    const source = await open(await seeded("Old meaning", me.id, everything(exerciseId)));
    valueOf(
      await invoke("modules.training.editExercise", {
        id: exerciseId,
        name: "Row",
        performanceFields: ["repetitions", "hold"],
        expectedVersion: 1,
      }),
    );
    const changed = await copied(source.id);
    expect(changed.steps).toEqual(source.steps);
    expect(changed.steps[1]).toMatchObject({ meaning: { performanceFields: FIELDS } });

    valueOf(
      await invoke("modules.training.retireExercise", { id: exerciseId, expectedVersion: 2 }),
    );
    expect(await copied(source.id)).toMatchObject({ hasRetiredExercise: true, ready: true });
    await ctx.seed((tx) => deleteSeedExercise(tx, exerciseId, before));
    const removed = await copied(source.id);
    expect(removed).toMatchObject({ ready: false, exercises: [{ state: "removed" }] });
    expect(removed.steps).toEqual(source.steps);
  });

  test("never changes with its source, nor its source with it", async () => {
    const source = await open(await seeded("Source", me.id));
    const made = await copied(source.id);
    const others = [{ ...build.exercise(press.id, 1), exerciseVersion: 1 }];
    await editSteps(made.id, 1, others);
    expect(await open(source.id)).toEqual(source);

    const second = await copied(source.id, { name: "Second" });
    await editSteps(source.id, 1, others);
    expect(await open(second.id)).toEqual(second);
  });

  test("is no favourite and has no tags, though its source is and has", async () => {
    const source = await seeded("Marked", me.id);
    valueOf(
      await invoke("modules.training.setRoutineFavourite", { routine: source, favourite: true }),
    );
    valueOf(
      await invoke("modules.training.addRoutinePersonalTag", { routine: source, name: "Travel" }),
    );
    const { id } = await copied(source);
    const { routines } = z
      .object({ routines: z.array(z.string()) })
      .parse(valueOf(await invoke("modules.training.listFavourites", {})));
    expect(routines).toContain(source);
    expect(routines).not.toContain(id);
    const { tags } = z
      .object({ tags: z.array(z.object({ routines: z.array(z.string()) })) })
      .parse(valueOf(await invoke("modules.training.listPersonalTags", {})));
    expect(tags.flatMap((tag) => tag.routines)).toEqual([source]);
  });
});

test("a copy given no name takes its source's", async () => {
  const source = await seeded("Same name", null);
  const input = { id: ctx.ids.next(), source };
  expect(await invoke("modules.training.copyRoutine", input)).toMatchObject({
    value: { name: "Same name", origin: "private" },
  });
});

describe("what may be copied", () => {
  test("a Wellkin routine that isn't ready can be, as its page can be opened", async () => {
    const source = await seeded("Half built", null, [build.series(2, [])]);
    expect(await copied(source)).toMatchObject({ origin: "private", ready: false });
  });

  test("another user's, a removed one and one that never was are all not found", async () => {
    const theirs = await seeded("Theirs", someoneElse.id);
    const removed = await seeded("Removed", null);
    await ctx.seed((tx) => deleteSeedRoutine(tx, removed, before));
    for (const source of [theirs, removed, ctx.ids.next()]) {
      const id = ctx.ids.next();
      expect(await copy(source, { id })).toMatchObject({
        ok: false,
        error: { code: "not_found" },
      });
      expect(await invoke("modules.training.getRoutine", { id })).toMatchObject({ ok: false });
    }
  });

  test("nothing past the most routines one user may have", async () => {
    const full = await ctx.createUser();
    const source = await seeded("Wellkin's", null);
    await ctx.seed(async (tx) => {
      const rows = Array.from({ length: MAX_PRIVATE_ROUTINES }, (_, index) => ({
        id: ctx.ids.next(),
        ownerId: full.id,
        name: `Routine ${index}`,
        steps: [],
        exerciseIds: [],
        createdAt: before,
        updatedAt: before,
      }));
      await tx.insert(routine).values(rows);
    });
    expect(await copy(source, { userId: full.id })).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "id", rule: "too_many" }] },
      },
    });
  });
});

describe("copying again under the same id", () => {
  test("gives the copy already made", async () => {
    const source = await seeded("Once", null);
    const id = ctx.ids.next();
    await copied(source, { id });
    expect(await copy(source, { id })).toMatchObject({
      meta: { outcome: "replayed" },
      value: { id },
    });
  });

  test("is refused once either changed, for another name or source, and for its source", async () => {
    const source = await seeded("Changing", me.id);
    const conflict = { ok: false, error: { code: "conflict" } };
    const { id } = await copied(source);
    expect(await copy(source, { id, name: "Other" })).toMatchObject(conflict);
    expect(await copy(await seeded("Another", null), { id })).toMatchObject(conflict);
    expect(await copy(source, { id: source, name: "Changing" })).toMatchObject(conflict);
    await editSteps(id, 1, []);
    expect(await copy(source, { id })).toMatchObject(conflict);
  });

  test("never answers for another user's routine", async () => {
    const theirs = await seeded("Theirs", someoneElse.id);
    const source = await seeded("Mine", me.id);
    expect(await copy(source, { id: theirs })).toMatchObject({ error: { code: "not_found" } });
  });
});
