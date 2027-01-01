import { grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { reps, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { writeSeedExercises } from "../seed/write-exercises.ts";
import { routineGroupOutput } from "./routine-groups.ts";
import { routineOutput } from "./routine-output.ts";
import { routineGroup } from "./schema.ts";
import { systemRoutineGroupOutput } from "./system-routine-groups.ts";

const now = new Date("2026-03-01T09:30:00Z");
const ctx = await createTestContext({ modules: [trainingServer], clock: { now: () => now } });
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

const administer = (capability: string, input: object, by = administrator.id) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, {
    principal: { kind: "user", id: by },
    subject: { kind: "global" },
  } satisfies Invocation);
const asUser = (capability: string, input: object, id = user.id) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, ctx.as.user(id));

async function value<T extends z.ZodType>(shape: T, result: Promise<unknown>) {
  return shape.parse(
    z.object({ ok: z.literal(true), value: z.unknown() }).parse(await result).value,
  );
}
const refusedWith = (field: string, rule: string) => ({
  ok: false,
  error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
});

const build = stepBuilder(() => ctx.ids.next());
const squats = (): StepInput[] => [
  { ...build.exercise(SQUAT, 2, { repetitions: reps(8) }), exerciseVersion: 1 },
];
type Routine = z.infer<typeof routineOutput>;
/** A new Wellkin routine, ready unless it has no steps. */
const routine = (name: string, steps = squats()) =>
  value(routineOutput, administer("createSystemRoutine", { id: ctx.ids.next(), name, steps }));
const retireRoutine = ({ id, version }: Routine) =>
  value(routineOutput, administer("retireSystemRoutine", { id, expectedVersion: version }));

let made = 0;
/** What a new group of `routines` is saved with, under a name no other has. */
const holding = (...routines: readonly Routine[]) => ({
  id: ctx.ids.next(),
  name: `Group ${++made}`,
  routines: routines.map(({ id }) => id),
});
const create = (sent: ReturnType<typeof holding> & { level?: string; description?: string }) =>
  value(systemRoutineGroupOutput, administer("createRoutineGroup", sent));

const listed = async () =>
  (
    await value(
      z.object({ items: z.array(systemRoutineGroupOutput) }),
      administer("listSystemRoutineGroups", {}),
    )
  ).items;
/** The names of the routines a user sees in group `id`, or undefined when they don't see it. */
const seen = async (id: string) =>
  (
    await value(z.object({ items: z.array(routineGroupOutput) }), asUser("listRoutineGroups", {}))
  ).items
    .find((each) => each.id === id)
    ?.routines.map(({ name }) => name);

let one: Routine;
let two: Routine;
let three: Routine;
beforeEach(async () => {
  [one, two, three] = [await routine("One"), await routine("Two"), await routine("Three")];
});

describe("making a group", () => {
  test("lists it for users with what it says of itself, its routines in its order", async () => {
    const sent = {
      ...holding(three, one, two),
      name: "Three-day full body",
      level: "beginner",
      description: "Three routines.",
    };

    expect(await administer("createRoutineGroup", sent)).toMatchObject({
      ok: true,
      value: {
        id: sent.id,
        name: "Three-day full body",
        level: "beginner",
        description: "Three routines.",
        routines: [{ name: "Three" }, { name: "One" }, { name: "Two" }],
        visible: true,
        retiredAt: null,
        version: 1,
      },
      meta: { outcome: "created" },
    });
    expect(await seen(sent.id)).toEqual(["Three", "One", "Two"]);
  });

  test("records Wellkin as its owner, and a user's own group is listed for nobody else", async () => {
    const { id } = await create(holding(one, two));
    const [stored] = await ctx.db.select().from(routineGroup).where(eq(routineGroup.id, id));
    if (!stored) throw new Error("The group wasn't stored");
    expect(stored.ownerId).toBeNull();

    const own = { ...stored, id: ctx.ids.next(), name: "A user's own", ownerId: user.id };
    await ctx.seed(async (tx) => {
      await tx.insert(routineGroup).values(own);
    });
    expect(await seen(own.id)).toBeUndefined();
    expect((await listed()).map((group) => group.id)).not.toContain(own.id);
  });

  test("replays a retry, and refuses another group under the same id", async () => {
    const sent = holding(one, two);
    await create(sent);

    expect(await administer("createRoutineGroup", sent)).toMatchObject({
      ok: true,
      meta: { outcome: "replayed" },
    });
    expect(
      await administer("createRoutineGroup", { ...sent, routines: [two.id, one.id] }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  test("needs a name and at least one routine", async () => {
    expect(
      await administer("createRoutineGroup", { ...holding(one, two), name: " " }),
    ).toMatchObject(refusedWith("name", "required"));
    const empty = { ok: false, error: { code: "invalid_input" } };
    expect(await administer("createRoutineGroup", holding())).toMatchObject(empty);

    const { id, name } = await create(holding(one));
    const edit = { id, name, routines: [], expectedVersion: 1 };
    expect(await administer("editRoutineGroup", edit)).toMatchObject(empty);
  });

  test("of one routine saves it, hidden from users until it has a second", async () => {
    const group = await create(holding(one));
    expect(group.visible).toBe(false);
    expect(await seen(group.id)).toBeUndefined();

    await administer("editRoutineGroup", {
      id: group.id,
      name: group.name,
      routines: [one.id, two.id],
      expectedVersion: 1,
    });
    expect(await seen(group.id)).toEqual(["One", "Two"]);
  });

  test("gives a name two groups are renamed to at once to one of them", async () => {
    const groups = await Promise.all(Array.from({ length: 6 }, () => create(holding(one, two))));
    const results = await Promise.all(
      groups.map(({ id }) =>
        administer("editRoutineGroup", {
          id,
          name: "Wanted by all",
          routines: [one.id, two.id],
          expectedVersion: 1,
        }),
      ),
    );

    expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    for (const refused of results.filter(({ ok }) => !ok)) {
      expect(refused).toMatchObject(refusedWith("name", "name_taken"));
    }
  });

  test("holds at most 100 routines", async () => {
    const tooMany = Array.from({ length: 101 }, () => ctx.ids.next());
    expect(
      await administer("createRoutineGroup", { ...holding(one), routines: tooMany }),
    ).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("takes a name no other group has, ignoring case, retired ones included", async () => {
    const group = await create({ ...holding(one, two), name: "Upper and lower split" });
    await administer("retireRoutineGroup", { id: group.id, expectedVersion: 1 });
    const other = await create(holding(one, two));
    const taken = refusedWith("name", "name_taken");

    expect(
      await administer("createRoutineGroup", { ...holding(one), name: "UPPER and lower split" }),
    ).toMatchObject(taken);
    expect(
      await administer("editRoutineGroup", {
        id: other.id,
        name: "upper and lower SPLIT",
        routines: [one.id],
        expectedVersion: 1,
      }),
    ).toMatchObject(taken);
    // Its own name isn't another's.
    expect(
      await administer("editRoutineGroup", {
        id: group.id,
        name: "Upper and Lower split",
        routines: [one.id],
        expectedVersion: 2,
      }),
    ).toMatchObject({ ok: true });
  });
});

describe("the routines in a group", () => {
  test("are Wellkin's, never a private one, the administrator's own included", async () => {
    const own = await value(
      routineOutput,
      asUser("createRoutine", { id: ctx.ids.next(), name: "Mine", steps: [] }, administrator.id),
    );

    expect(await administer("createRoutineGroup", holding(one, own))).toMatchObject(
      refusedWith(`routines.${own.id}`, "unknown"),
    );
  });

  test("can't newly be a retired one; one retired since keeps its place", async () => {
    const group = await create(holding(one, two, three));
    await retireRoutine(two);
    const edit = { id: group.id, name: group.name, expectedVersion: 1 };
    const other = await create(holding(one, three));

    expect(await administer("createRoutineGroup", holding(one, two))).toMatchObject(
      refusedWith(`routines.${two.id}`, "retired"),
    );
    expect(
      await administer("editRoutineGroup", {
        id: other.id,
        name: other.name,
        routines: [one.id, three.id, two.id],
        expectedVersion: 1,
      }),
    ).toMatchObject(refusedWith(`routines.${two.id}`, "retired"));
    expect(
      await administer("editRoutineGroup", { ...edit, routines: [three.id, two.id, one.id] }),
    ).toMatchObject({
      ok: true,
      value: {
        routines: [{ name: "Three" }, { name: "Two", retiredAt: now.toISOString() }, {}],
        visible: true,
      },
    });
    expect(await seen(group.id)).toEqual(["Three", "One"]);
  });

  test("can be a not ready one, which hides the group", async () => {
    const group = await create(holding(one, two, await routine("Unfinished", [])));

    expect(group).toMatchObject({ visible: false, routines: [{}, {}, { ready: false }] });
    expect(await seen(group.id)).toBeUndefined();
  });
});

test("editing replaces the whole group, unless it changed since it was read", async () => {
  const group = await create({ ...holding(one, two), level: "beginner" });
  const edit = { id: group.id, name: "Renamed group", routines: [two.id, three.id] };

  expect(await administer("editRoutineGroup", { ...edit, expectedVersion: 1 })).toMatchObject({
    ok: true,
    value: {
      name: "Renamed group",
      level: null,
      routines: [{ name: "Two" }, { name: "Three" }],
      version: 2,
    },
  });
  expect(await administer("getSystemRoutineGroup", { id: group.id })).toMatchObject({
    ok: true,
    value: { name: "Renamed group", version: 2 },
  });
  expect(await administer("editRoutineGroup", { ...edit, expectedVersion: 1 })).toMatchObject({
    ok: false,
    error: { code: "conflict", details: { currentVersion: 2 } },
  });
});

test("a retired group leaves users, stays listed with its routines, and is restored", async () => {
  const about = { level: "beginner", description: "Two routines." };
  const { id, name } = await create({ ...holding(one, two), ...about });

  expect(await administer("retireRoutineGroup", { id, expectedVersion: 1 })).toMatchObject({
    ok: true,
    value: { retiredAt: now.toISOString(), visible: false, version: 2 },
  });
  expect(await seen(id)).toBeUndefined();
  expect((await listed()).find((group) => group.id === id)).toMatchObject({
    retiredAt: now.toISOString(),
    routines: [{ name: "One", retiredAt: null }, { name: "Two" }],
  });

  expect(await administer("restoreRoutineGroup", { id, expectedVersion: 2 })).toMatchObject({
    ok: true,
    value: { ...about, name, retiredAt: null, visible: true, version: 3 },
  });
  expect(await seen(id)).toEqual(["One", "Two"]);
});

test("lists every group by name, those users don't see too", async () => {
  const wanted = ["alpha 10", "Alpha 2", "Beta"];
  await create({ ...holding(one), name: "Beta" });
  await create({ ...holding(one, two), name: "alpha 10" });
  await create({ ...holding(one, two), name: "Alpha 2" });

  const names = (await listed()).map(({ name }) => name).filter((name) => wanted.includes(name));
  expect(names).toEqual(["Alpha 2", "alpha 10", "Beta"]);
});

const using = (id: string) => administer("listGroupsUsingRoutine", { id });

describe("the groups a routine is in", () => {
  test("are listed by name, saying which retiring it would hide, and it does", async () => {
    const pair = await create({ ...holding(one, two), name: "Zigzag pair" });
    const trio = await create({ ...holding(one, two, three), name: "A trio" });
    const alone = await create({ ...holding(two), name: "Mobility alone" });
    const retired = await create({ ...holding(one, two), name: "Retired pair" });
    await administer("retireRoutineGroup", { id: retired.id, expectedVersion: 1 });
    await create(holding(one, three));

    expect(await using(two.id)).toEqual({
      ok: true,
      value: {
        items: [
          { id: trio.id, name: "A trio", visible: true, hiddenIfRetired: false },
          { id: alone.id, name: "Mobility alone", visible: false, hiddenIfRetired: false },
          { id: pair.id, name: "Zigzag pair", visible: true, hiddenIfRetired: true },
        ],
      },
    });

    await retireRoutine(two);
    expect(await seen(pair.id)).toBeUndefined();
    expect(await seen(trio.id)).toEqual(["One", "Three"]);
  });

  test("are answered for a Wellkin routine only", async () => {
    const own = await value(
      routineOutput,
      asUser("createRoutine", { id: ctx.ids.next(), name: "Mine", steps: [] }, administrator.id),
    );
    expect(await using(own.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

test("refuses everyone but an administrator, and a group there isn't", async () => {
  const group = await create(holding(one, two));
  const at = (id: string): [string, object][] => [
    ["getSystemRoutineGroup", { id }],
    ["editRoutineGroup", { id, name: "Taken", routines: [one.id], expectedVersion: 1 }],
    ["retireRoutineGroup", { id, expectedVersion: 1 }],
    ["restoreRoutineGroup", { id, expectedVersion: 1 }],
  ];
  const others: [string, object][] = [
    ["listSystemRoutineGroups", {}],
    ["listGroupsUsingRoutine", { id: one.id }],
    ["createRoutineGroup", holding(one, two)],
  ];

  for (const [capability, input] of [...others, ...at(group.id)]) {
    expect({ capability, answer: await administer(capability, input, user.id) }).toMatchObject({
      capability,
      answer: { ok: false, error: { code: "forbidden" } },
    });
  }
  for (const [capability, input] of at(ctx.ids.next())) {
    expect({ capability, answer: await administer(capability, input) }).toMatchObject({
      capability,
      answer: { ok: false, error: { code: "not_found" } },
    });
  }
});
