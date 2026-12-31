import { createTestContext } from "@wellkin/core/testing";
import { inArray } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { reps, stepBuilder } from "../seed/routine-steps.ts";
import { writeSeedExercises } from "../seed/write-exercises.ts";
import { deleteSeedRoutine, writeSeedRoutines } from "../seed/write-routines.ts";
import { routineOutput, routineSummaryOutput } from "./routine-output.ts";
import { routine } from "./schema.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const build = stepBuilder(() => ctx.ids.next());
const press = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Press",
  activity: "strength",
  equipment: { kind: "none" } as const,
  performanceFields: ["repetitions"],
};
await ctx.seed((tx) => writeSeedExercises(tx, [press], now));

async function seeded(name: string, ownerId: string | null) {
  const id = ctx.ids.next();
  const steps = [build.exercise(press.id, 3, { repetitions: reps(5) })];
  await ctx.seed((tx) => writeSeedRoutines(tx, [{ id, ownerId, name, steps }], now));
  return id;
}
const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const valueOf = (result: Awaited<ReturnType<typeof invoke>>) => {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
};
const open = async (id: string) =>
  routineOutput.parse(valueOf(await invoke("modules.training.getRoutine", { id })));
const change = (action: "retire" | "restore", id: string, expectedVersion: number) =>
  invoke(`modules.training.${action}Routine`, { id, expectedVersion });
const changed = async (...of: Parameters<typeof change>) =>
  routineOutput.parse(valueOf(await change(...of)));
const listed = async (input: object = {}, userId = me.id) =>
  z
    .object({ items: z.array(routineSummaryOutput) })
    .parse(valueOf(await invoke("modules.training.listRoutines", input, userId))).items;
const namesIn = async (...of: Parameters<typeof listed>) =>
  (await listed(...of)).map(({ name }) => name);

describe("retiring a routine", () => {
  test("takes it out of the list, and it still opens, marked retired", async () => {
    const id = await seeded("Leg day", me.id);
    const retired = await changed("retire", id, 1);
    expect(retired).toMatchObject({ name: "Leg day", version: 2 });
    expect(retired.retiredAt).not.toBeNull();
    expect(await namesIn()).not.toContain("Leg day");
    expect(await open(id)).toEqual(retired);
  });
});

const shown = async (id: string) => {
  const { version: _version, updatedAt: _updated, ...rest } = await open(id);
  return rest;
};
const personal = async () => [
  valueOf(await invoke("modules.training.listFavourites", {})),
  valueOf(await invoke("modules.training.listPersonalTags", {})),
];

describe("restoring a routine", () => {
  test("puts it back as it was, its favourite and tags kept all along", async () => {
    const id = await seeded("Marked", me.id);
    valueOf(await invoke("modules.training.setRoutineFavourite", { routine: id, favourite: true }));
    valueOf(await invoke("modules.training.addRoutinePersonalTag", { routine: id, name: "Gym" }));
    const [before, listing, marks] = [await shown(id), await listed(), await personal()];
    await changed("retire", id, 1);
    expect(await personal()).toEqual(marks);
    // Retired, a favourite stays in the list, marked, to show among favourites.
    expect((await listed()).find((item) => item.id === id)?.retiredAt).not.toBeNull();
    await changed("restore", id, 2);
    expect([await shown(id), await listed(), await personal()]).toEqual([before, listing, marks]);
  });

  test("a retired routine can be edited, and stays retired", async () => {
    const id = await seeded("Edited while away", me.id);
    await changed("retire", id, 1);
    const edit = { id, name: "Edited", steps: [], expectedVersion: 2 };
    expect(valueOf(await invoke("modules.training.editRoutine", edit))).toMatchObject({
      name: "Edited",
      retiredAt: (await open(id)).retiredAt,
      version: 3,
    });
    expect((await open(id)).retiredAt).not.toBeNull();
  });
});

describe("the user's retired routines", () => {
  test("are listed only when asked for, marked, and only their own", async () => {
    const mine = await seeded("Mine, retired", me.id);
    const theirs = await seeded("Theirs, retired", someoneElse.id);
    await changed("retire", mine, 1);
    valueOf(
      await invoke(
        "modules.training.retireRoutine",
        { id: theirs, expectedVersion: 1 },
        someoneElse.id,
      ),
    );
    expect(await namesIn()).not.toContain("Mine, retired");
    const items = await listed({ includeRetired: true });
    expect(items.find(({ id }) => id === mine)?.retiredAt).not.toBeNull();
    expect(items.map(({ id }) => id)).not.toContain(theirs);
  });

  test("never bring along Wellkin's retired ones, unless a favourite", async () => {
    const [plain, starred] = [await seeded("Withdrawn", null), await seeded("Withdrawn too", null)];
    await ctx.seed(async (tx) => {
      const ids = [plain, starred];
      await tx.update(routine).set({ retiredAt: now }).where(inArray(routine.id, ids));
    });
    valueOf(
      await invoke("modules.training.setRoutineFavourite", { routine: starred, favourite: true }),
    );
    const names = await namesIn({ includeRetired: true });
    expect(names).toContain("Withdrawn too");
    expect(names).not.toContain("Withdrawn");
  });
});

describe("who may retire and restore", () => {
  test("only the owner: another user's, Wellkin's and a removed one are not found", async () => {
    const removed = await seeded("Removed", me.id);
    await ctx.seed((tx) => deleteSeedRoutine(tx, removed, now));
    const ids = [await seeded("Theirs", someoneElse.id), await seeded("Wellkin's", null), removed];
    for (const id of ids) {
      for (const action of ["retire", "restore"] as const) {
        expect(await change(action, id, 1)).toMatchObject({
          ok: false,
          error: { code: "not_found" },
        });
      }
    }
    expect(await namesIn({}, someoneElse.id)).toEqual(
      expect.arrayContaining(["Theirs", "Wellkin's"]),
    );
  });

  test("nobody from a version that has moved on", async () => {
    const id = await seeded("Changed since", me.id);
    const stale = { error: { code: "conflict", details: { currentVersion: 2 } } };
    await changed("retire", id, 1);
    expect(await change("retire", id, 1)).toMatchObject(stale);
    expect(await change("restore", id, 1)).toMatchObject(stale);
  });

  test("again changes nothing", async () => {
    const id = await seeded("Twice", me.id);
    const retired = await changed("retire", id, 1);
    expect(await changed("retire", id, 2)).toEqual(retired);
    const restored = await changed("restore", id, 2);
    expect(await changed("restore", id, 3)).toEqual(restored);
  });
});
