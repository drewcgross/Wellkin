import { type Clock, grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import type { Baseline } from "../baseline/baseline.ts";
import { writeSeedVocabulary } from "../seed/write-exercises.ts";
import { baselineId, importBaseline } from "./import-baseline.ts";

// The clock is moved on between writes, so history stamps each change with its own time.
let now = new Date("2026-03-01T09:30:00Z");
const clock: Clock = { now: () => new Date(now) };
const ctx = await createTestContext({ modules: [trainingServer], clock });
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const user = await ctx.createUser();

const STRENGTH = baselineId("activity", "strength");
const KETTLEBELL = ctx.ids.next();
await ctx.seed((tx) =>
  writeSeedVocabulary(tx, "equipment", [{ id: KETTLEBELL, name: "Kettlebell" }], now),
);

const BASELINE: Baseline = {
  activityCategories: [],
  families: [],
  equipment: [],
  exercises: [
    {
      key: "push-up",
      name: "Push-up",
      alternateNames: [],
      description: null,
      instructions: [],
      activity: "strength",
      family: null,
      muscleGroups: { primary: ["chest"], secondary: [] },
      equipment: { kind: "none" },
      performanceFields: ["repetitions"],
      laterality: "bilateral",
      loadBasis: "total",
      distanceScale: null,
    },
  ],
};
await importBaseline(ctx.db, BASELINE);
const PUSH_UP = baselineId("exercise", "push-up");

const onGlobal = (id: string): Invocation => ({
  principal: { kind: "user", id },
  subject: { kind: "global" },
});
const administer = (capability: string, input: object, by = administrator.id) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, onGlobal(by));
const asUser = (capability: string, input: object) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, ctx.as.user(user.id));

const exerciseShape = z.looseObject({ id: z.string(), name: z.string(), version: z.number() });
async function value<T extends z.ZodType>(shape: T, result: Promise<unknown>) {
  return shape.parse(
    z.object({ ok: z.literal(true), value: z.unknown() }).parse(await result).value,
  );
}
const listedNames = async (capability: string, input: object = {}) =>
  (
    await value(
      z.object({ items: z.array(z.looseObject({ name: z.string() })) }),
      capability === "listExercises" ? asUser(capability, input) : administer(capability, input),
    )
  ).items.map(({ name }) => name);

const swing = {
  name: "Kettlebell swing",
  activityCategoryId: STRENGTH,
  equipmentRequirement: { kind: "needs", needs: [[KETTLEBELL]] },
  performanceFields: ["repetitions", "load"],
};

/** A new system exercise, made by the administrator. */
async function made(name: string) {
  return value(
    exerciseShape,
    administer("createSystemExercise", { id: ctx.ids.next(), ...swing, name }),
  );
}

describe("creating a system exercise", () => {
  test("makes a Wellkin exercise every user sees, with no catalogue key", async () => {
    const id = ctx.ids.next();

    const created = await administer("createSystemExercise", { id, ...swing });

    expect(created).toMatchObject({
      ok: true,
      value: { id, name: "Kettlebell swing", origin: "system", version: 1 },
      meta: { outcome: "created" },
    });
    expect(await asUser("getExercise", { id })).toMatchObject({
      ok: true,
      value: { origin: "system", activityCategory: { id: STRENGTH } },
    });
    expect(await administer("listSystemExercises", {})).toMatchObject({
      ok: true,
      value: {
        items: expect.arrayContaining([
          expect.objectContaining({ id, origin: "system", retiredAt: null, catalogueKey: null }),
        ]),
      },
    });
  });

  test("needs an activity category, and equipment that is none or needs", async () => {
    const refused = await administer("createSystemExercise", {
      id: ctx.ids.next(),
      name: "Wall sit",
    });

    expect(refused).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: {
          violations: expect.arrayContaining([
            { field: "activityCategoryId", rule: "required" },
            { field: "equipmentRequirement", rule: "required" },
          ]),
        },
      },
    });
  });

  test("replays a retry, and refuses another exercise under the same id", async () => {
    const id = ctx.ids.next();
    await administer("createSystemExercise", { id, ...swing });

    expect(await administer("createSystemExercise", { id, ...swing })).toMatchObject({
      ok: true,
      meta: { outcome: "replayed" },
    });
    expect(
      await administer("createSystemExercise", { id, ...swing, name: "Goblet squat" }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });
  });
});

describe("editing a system exercise", () => {
  test("changes it for every user, never a user's copy, and keeps its history", async () => {
    const original = await made("Two-hand swing");
    const copy = await value(
      exerciseShape,
      asUser("copyExercise", { id: ctx.ids.next(), source: original.id }),
    );
    const before = now.toISOString();
    now = new Date(now.getTime() + 60_000);

    const edited = await administer("editSystemExercise", {
      id: original.id,
      expectedVersion: 1,
      ...swing,
      name: "Russian swing",
    });

    expect(edited).toMatchObject({ ok: true, value: { name: "Russian swing", version: 2 } });
    expect(await asUser("getExercise", { id: original.id })).toMatchObject({
      value: { name: "Russian swing" },
    });
    expect(await asUser("getExercise", { id: copy.id })).toMatchObject({
      value: { name: "Two-hand swing", origin: "private", version: 1 },
    });
    expect(await asUser("getExerciseAsOf", { id: original.id, at: before })).toMatchObject({
      ok: true,
      value: { name: "Two-hand swing", version: 1 },
    });
    expect(
      await asUser("getExerciseAsOf", { id: original.id, at: now.toISOString() }),
    ).toMatchObject({ ok: true, value: { name: "Russian swing", version: 2 } });
  });

  test("refuses a stale version, a private exercise and the system rules", async () => {
    const exercise = await made("Single-arm swing");
    const mine = await value(
      exerciseShape,
      asUser("createExercise", { id: ctx.ids.next(), name: "My swing" }),
    );

    expect(
      await administer("editSystemExercise", { id: exercise.id, expectedVersion: 7, ...swing }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(
      await administer("editSystemExercise", { id: mine.id, expectedVersion: 1, ...swing }),
    ).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(
      await administer("editSystemExercise", {
        id: exercise.id,
        expectedVersion: 1,
        ...swing,
        activityCategoryId: null,
      }),
    ).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "activityCategoryId", rule: "required" }] },
      },
    });
  });
});

describe("retiring and restoring a system exercise", () => {
  test("takes it out of every library, listed for administrators under show retired", async () => {
    const exercise = await made("Swing to retire");

    expect(
      await administer("retireSystemExercise", { id: exercise.id, expectedVersion: 1 }),
    ).toMatchObject({ ok: true, value: { retiredAt: expect.any(String), version: 2 } });
    expect(await listedNames("listExercises", { includeRetired: true })).not.toContain(
      "Swing to retire",
    );
    expect(await listedNames("listSystemExercises")).not.toContain("Swing to retire");
    expect(await listedNames("listSystemExercises", { includeRetired: true })).toContain(
      "Swing to retire",
    );

    expect(
      await administer("restoreSystemExercise", { id: exercise.id, expectedVersion: 2 }),
    ).toMatchObject({ ok: true, value: { retiredAt: null, version: 3 } });
    expect(await listedNames("listExercises")).toContain("Swing to retire");
  });
});

describe("the baseline import after an administrator's changes", () => {
  test("changes nothing an administrator edited or retired", async () => {
    await administer("editSystemExercise", {
      id: PUSH_UP,
      expectedVersion: 1,
      name: "Press-up",
      activityCategoryId: STRENGTH,
      equipmentRequirement: { kind: "none" },
      performanceFields: ["repetitions"],
    });
    await administer("retireSystemExercise", { id: PUSH_UP, expectedVersion: 2 });

    await importBaseline(ctx.db, BASELINE);

    expect(await administer("listSystemExercises", { includeRetired: true })).toMatchObject({
      value: {
        items: expect.arrayContaining([
          expect.objectContaining({
            id: PUSH_UP,
            name: "Press-up",
            catalogueKey: "push-up",
            retiredAt: expect.any(String),
          }),
        ]),
      },
    });
    expect(await asUser("getExercise", { id: PUSH_UP })).toMatchObject({
      value: { name: "Press-up", version: 3 },
    });
  });
});

describe("a system exercise's references", () => {
  test("administrators add, change and remove its links, and users see them", async () => {
    const exercise = await made("Swing with links");
    const id = ctx.ids.next();

    const added = await administer("addSystemReferenceLink", {
      id,
      exercise: exercise.id,
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });
    const edited = await administer("editSystemReferenceLink", {
      id,
      url: "https://vimeo.com/123",
      label: "Coach's demo",
      expectedVersion: 1,
    });

    expect(added).toMatchObject({ ok: true, meta: { outcome: "created" } });
    expect(edited).toMatchObject({ ok: true, value: { label: "Coach's demo", version: 2 } });
    expect(await asUser("listReferenceLinks", { exercise: exercise.id })).toMatchObject({
      value: { items: [{ id, url: "https://vimeo.com/123" }] },
    });

    await administer("removeSystemReferenceLink", { id });

    expect(await asUser("listReferenceLinks", { exercise: exercise.id })).toMatchObject({
      value: { items: [] },
    });
  });

  test("never reach a user's own exercise or its links", async () => {
    const mine = await value(
      exerciseShape,
      asUser("createExercise", { id: ctx.ids.next(), name: "My lunge" }),
    );
    const link = ctx.ids.next();
    await asUser("addReferenceLink", { id: link, exercise: mine.id, url: "https://vimeo.com/1" });

    expect(
      await administer("addSystemReferenceLink", {
        id: ctx.ids.next(),
        exercise: mine.id,
        url: "https://vimeo.com/2",
      }),
    ).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await administer("removeSystemReferenceLink", { id: link })).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  test("administrators add and remove its images, and users see them", async () => {
    const exercise = await made("Swing with images");
    const png = await sharp({
      create: { width: 400, height: 300, channels: 3, background: { r: 200, g: 60, b: 20 } },
    })
      .png()
      .toBuffer();
    const id = ctx.ids.next();

    const added = await administer("addSystemExerciseImage", {
      id,
      exercise: exercise.id,
      image: png.toString("base64"),
    });

    expect(added).toMatchObject({ ok: true, value: { id }, meta: { outcome: "created" } });
    expect(await asUser("getExercise", { id: exercise.id })).toMatchObject({
      value: { images: [{ id }] },
    });

    expect(await administer("removeSystemExerciseImage", { id })).toMatchObject({ ok: true });
    expect(await asUser("getExercise", { id: exercise.id })).toMatchObject({
      value: { images: [] },
    });
  });
});

describe("who may maintain system exercises", () => {
  test("refuses someone who is not an administrator", async () => {
    const attempts = [
      ["listSystemExercises", {}],
      ["createSystemExercise", { id: ctx.ids.next(), ...swing }],
      ["editSystemExercise", { id: PUSH_UP, expectedVersion: 1, ...swing }],
      ["retireSystemExercise", { id: PUSH_UP, expectedVersion: 1 }],
      ["restoreSystemExercise", { id: PUSH_UP, expectedVersion: 1 }],
      [
        "addSystemReferenceLink",
        { id: ctx.ids.next(), exercise: PUSH_UP, url: "https://vimeo.com/1" },
      ],
      [
        "editSystemReferenceLink",
        { id: ctx.ids.next(), url: "https://vimeo.com/1", expectedVersion: 1 },
      ],
      ["removeSystemReferenceLink", { id: ctx.ids.next() }],
      ["addSystemExerciseImage", { id: ctx.ids.next(), exercise: PUSH_UP, image: "AAAA" }],
      ["removeSystemExerciseImage", { id: ctx.ids.next() }],
    ] as const;

    const refusals: [string, unknown][] = [];
    for (const [capability, input] of attempts) {
      const result = await administer(capability, input, user.id);
      refusals.push([capability, result.ok ? "ok" : result.error.code]);
    }

    expect(refusals).toEqual(attempts.map(([capability]) => [capability, "forbidden"]));
  });
});
