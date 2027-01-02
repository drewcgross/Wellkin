import {
  capabilitiesOf,
  type Clock,
  grantAdministrator,
  type Invocation,
} from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { reps, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { writeSeedExercises } from "../seed/write-exercises.ts";
import { writeSeedRoutineGroups } from "../seed/write-routine-groups.ts";
import { deleteSeedRoutine } from "../seed/write-routines.ts";
import { routineOutput } from "./routine-output.ts";
import { routineGroupOutput } from "./routine-groups.ts";
import { routineGroup } from "./schema.ts";

const now = new Date("2026-03-01T09:30:00Z");
const clock: Clock = { now: () => now };
const ctx = await createTestContext({ modules: [trainingServer], clock });
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const user = await ctx.createUser();

const SQUAT = ctx.ids.next();
await ctx.seed((tx) =>
  writeSeedExercises(
    tx,
    [
      {
        id: SQUAT,
        ownerId: null,
        name: "Test squat",
        activity: "strength",
        equipment: { kind: "none" },
        performanceFields: ["repetitions"],
      },
    ],
    now,
  ),
);

const administer = (capability: string, input: object) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, {
    principal: { kind: "user", id: administrator.id },
    subject: { kind: "global" },
  } satisfies Invocation);
const asUser = (capability: string, input: object) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, ctx.as.user(user.id));

async function value<T extends z.ZodType>(shape: T, result: Promise<unknown>) {
  return shape.parse(
    z.object({ ok: z.literal(true), value: z.unknown() }).parse(await result).value,
  );
}

const build = stepBuilder(() => ctx.ids.next());
const squats = (): StepInput[] => [
  { ...build.exercise(SQUAT, 2, { repetitions: reps(8) }), exerciseVersion: 1 },
];

/** A new Wellkin routine, ready unless it has no steps. */
const routine = (name: string, steps = squats()) =>
  value(routineOutput, administer("createSystemRoutine", { id: ctx.ids.next(), name, steps }));
type Routine = z.infer<typeof routineOutput>;

/** Retires or restores `target`, as it is now. */
async function set(target: Routine, change: "retire" | "restore") {
  const { version } = await value(routineOutput, asUser("getRoutine", { id: target.id }));
  await value(
    routineOutput,
    administer(`${change}SystemRoutine`, { id: target.id, expectedVersion: version }),
  );
}

let made = 0;
/** A new group that holds `routines`, by its id. */
async function group(routines: readonly Routine[], name = `Group ${++made}`): Promise<string> {
  const id = ctx.ids.next();
  await ctx.seed((tx) =>
    writeSeedRoutineGroups(tx, [{ id, name, routines: routines.map((each) => each.id) }], now),
  );
  return id;
}

/** Retires group `id`, or restores it with null, as an administrator would. */
const setGroupRetired = (id: string, retiredAt: Date | null) =>
  ctx.seed(async (tx) => {
    await tx.update(routineGroup).set({ retiredAt }).where(eq(routineGroup.id, id));
  });

const groups = async () =>
  (await value(z.object({ items: z.array(routineGroupOutput) }), asUser("listRoutineGroups", {})))
    .items;
/** The names of the routines a user sees in group `id`, or undefined when they don't see it. */
const seen = async (id: string) =>
  (await groups()).find((each) => each.id === id)?.routines.map(({ name }) => name);

/** The ids of the routines a user is offered. */
const catalogue = async () => {
  const shape = z.object({ items: z.array(z.object({ id: z.string() })) });
  return (await value(shape, asUser("listRoutines", {}))).items.map(({ id }) => id);
};

let one: Routine;
let two: Routine;
let three: Routine;
beforeEach(async () => {
  [one, two, three] = [await routine("One"), await routine("Two"), await routine("Three")];
});

test("lists a group with what it says of itself, and its routines in its order", async () => {
  const id = ctx.ids.next();
  await ctx.seed((tx) =>
    writeSeedRoutineGroups(
      tx,
      [
        {
          id,
          name: "Three-day full body",
          level: "beginner",
          description: "Three routines.",
          routines: [three.id, one.id, two.id],
        },
      ],
      now,
    ),
  );

  expect((await groups()).find((each) => each.id === id)).toMatchObject({
    name: "Three-day full body",
    level: "beginner",
    description: "Three routines.",
    routines: [
      { id: three.id, name: "Three", exerciseCount: 1, muscles: { unspecified: [SQUAT] } },
      { id: one.id },
      { id: two.id },
    ],
  });
});

test("lists groups by name, whatever their case", async () => {
  const wanted = ["alpha 10", "Alpha 2", "Beta"];
  await group([one, two], "Beta");
  await group([one, two], "alpha 10");
  await group([one, two], "Alpha 2");

  const names = (await groups()).map(({ name }) => name).filter((name) => wanted.includes(name));
  expect(names).toEqual(["Alpha 2", "alpha 10", "Beta"]);
});

describe("who sees a group", () => {
  test("nobody, of one routine", async () => {
    expect(await seen(await group([one]))).toBeUndefined();
  });

  test("every user, of two or more that are ready", async () => {
    expect(await seen(await group([one, two]))).toEqual(["One", "Two"]);
  });

  test("a retired routine leaves it, and comes back in its place", async () => {
    const id = await group([one, two, three]);

    await set(two, "retire");
    expect(await seen(id)).toEqual(["One", "Three"]);

    await set(two, "restore");
    expect(await seen(id)).toEqual(["One", "Two", "Three"]);
  });

  test("nobody, while fewer than two are left after the retired ones", async () => {
    const id = await group([one, two]);

    await set(two, "retire");
    expect(await seen(id)).toBeUndefined();

    await set(two, "restore");
    expect(await seen(id)).toEqual(["One", "Two"]);
  });

  test("nobody, while any routine isn't ready", async () => {
    const unfinished = await routine("Unfinished", []);
    const id = await group([one, two, unfinished]);
    expect(await seen(id)).toBeUndefined();
    expect(await catalogue()).not.toContain(unfinished.id);

    await administer("editSystemRoutine", {
      id: unfinished.id,
      name: "Finished",
      steps: squats(),
      expectedVersion: 1,
    });
    expect(await seen(id)).toEqual(["One", "Two", "Finished"]);
    expect(await catalogue()).toContain(unfinished.id);
  });

  test("nobody, of a retired group, until it is restored", async () => {
    const id = await group([one, two]);

    await setGroupRetired(id, now);
    expect(await seen(id)).toBeUndefined();

    await setGroupRetired(id, null);
    expect(await seen(id)).toEqual(["One", "Two"]);
  });

  test("a routine deleted outside the application leaves it", async () => {
    const id = await group([one, two, three]);

    await ctx.seed((tx) => deleteSeedRoutine(tx, one.id, now));

    expect(await seen(id)).toEqual(["Two", "Three"]);
  });
});

test("a copy of a routine is in none of its groups", async () => {
  const id = await group([one, two]);

  const copy = await value(
    routineOutput,
    asUser("copyRoutine", { id: ctx.ids.next(), source: one.id }),
  );

  expect(await seen(id)).toEqual(["One", "Two"]);
  const holding = (await groups()).filter(({ routines }) =>
    routines.some((each) => each.id === copy.id),
  );
  expect(holding).toEqual([]);
});

test("only an administrator can be offered a way to change a group", () => {
  const writes = capabilitiesOf(trainingServer, [trainingServer]).filter(
    ({ id, kind }) => id.includes("RoutineGroup") && kind !== "query",
  );

  expect(writes.filter(({ requiresAdministrator }) => !requiresAdministrator)).toEqual([]);
});

const seedWith = (routines: string[], name = "Seeded") =>
  ctx.seed((tx) => writeSeedRoutineGroups(tx, [{ id: ctx.ids.next(), name, routines }], now));

describe("a seeded group", () => {
  test("holds Wellkin routines only, each once, and at least one", async () => {
    const own = await value(
      routineOutput,
      asUser("createRoutine", { id: ctx.ids.next(), name: "Mine", steps: [] }),
    );

    await expect(seedWith([one.id, own.id])).rejects.toThrow("isn't one of Wellkin's");
    await expect(seedWith([one.id, one.id])).rejects.toThrow("in it twice");
    await expect(seedWith([])).rejects.toThrow("Too small");
  });

  test("has a name no other has, ignoring case", async () => {
    await group([one, two], "Upper and lower split");

    await expect(seedWith([one.id, two.id], "UPPER AND LOWER SPLIT")).rejects.toThrow(
      "routine_group",
    );
  });
});
