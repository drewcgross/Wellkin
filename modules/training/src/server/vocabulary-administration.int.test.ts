import { grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { writeSeedExercises, writeSeedVocabulary } from "../seed/write-exercises.ts";

// Now is 2026-03-01T09:30:00Z; the seeded items date from a month before.
const ctx = await createTestContext({ modules: [trainingServer] });
const seeded = new Date("2026-02-01T08:00:00Z");
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const user = await ctx.createUser();

const KETTLEBELL = ctx.ids.next();
const SWING = ctx.ids.next();
await ctx.seed(async (tx) => {
  await writeSeedVocabulary(tx, "equipment", [{ id: KETTLEBELL, name: "Kettlebell" }], seeded);
  await writeSeedExercises(
    tx,
    [
      {
        id: SWING,
        ownerId: null,
        name: "Kettlebell swing",
        activity: "strength",
        equipment: { kind: "needs", needs: [[KETTLEBELL]] },
        performanceFields: ["repetitions"],
      },
    ],
    seeded,
  );
});

const onGlobal = (id: string): Invocation => ({
  principal: { kind: "user", id },
  subject: { kind: "global" },
});
const as = (id: string, capability: string, input: object) =>
  ctx.dispatcher.invoke(capability, input, onGlobal(id));
const administer = (capability: string, input: object) =>
  as(administrator.id, `modules.training.${capability}`, input);
const vocabularies = () => administer("listVocabularies", {});
const swing = () =>
  ctx.dispatcher.invoke("modules.training.getExercise", { id: SWING }, ctx.as.user(user.id));

const itemsOf = (result: Awaited<ReturnType<typeof vocabularies>>, list: string) =>
  z
    .record(z.string(), z.array(z.looseObject({ name: z.string(), retired: z.boolean() })))
    .parse(result.ok ? result.value : null)[list];

describe("listing the vocabularies", () => {
  test("gives each vocabulary's items, activity categories in the library's order", async () => {
    const result = await vocabularies();

    expect(result).toMatchObject({
      ok: true,
      value: {
        activityCategories: [
          { name: "Strength", catalogueKey: "strength", retired: false, version: 1 },
          { name: "Cardio" },
          { name: "Mobility" },
          { name: "Balance" },
          { name: "Sport" },
          { name: "Martial arts" },
        ],
        equipment: [
          { id: KETTLEBELL, name: "Kettlebell", catalogueKey: null, retired: false, version: 1 },
        ],
        families: [],
      },
    });
  });
});

describe("adding a vocabulary item", () => {
  test("stores it, ordered by name among the rest, and offers it for new choices", async () => {
    const id = ctx.ids.next();

    const added = await administer("createVocabularyItem", {
      vocabulary: "equipment",
      id,
      name: "  Ab wheel ",
    });

    expect(added).toEqual({
      ok: true,
      value: { id, name: "Ab wheel", catalogueKey: null, retired: false, version: 1 },
      meta: { outcome: "created" },
    });
    expect(itemsOf(await vocabularies(), "equipment")?.map(({ name }) => name)).toEqual([
      "Ab wheel",
      "Kettlebell",
    ]);
  });

  test("puts a new activity category after the others", async () => {
    await administer("createVocabularyItem", {
      vocabulary: "activityCategory",
      id: ctx.ids.next(),
      name: "Dance",
    });

    expect(itemsOf(await vocabularies(), "activityCategories")?.at(-1)?.name).toBe("Dance");
  });

  test("replays a retry, and refuses another item under the same id", async () => {
    const id = ctx.ids.next();
    const add = (name: string) =>
      administer("createVocabularyItem", { vocabulary: "family", id, name });
    await add("Squat");

    expect(await add("Squat")).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
    expect(await add("Lunge")).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  test("refuses a name another item in the vocabulary has, in any case, retired or not", async () => {
    const taken = await administer("createVocabularyItem", {
      vocabulary: "equipment",
      id: ctx.ids.next(),
      name: "KETTLEBELL",
    });

    expect(taken).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "name", rule: "name_taken" }] },
      },
    });
  });

  test("refuses a blank name", async () => {
    const blank = await administer("createVocabularyItem", {
      vocabulary: "equipment",
      id: ctx.ids.next(),
      name: "   ",
    });

    expect(blank).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });
});

describe("renaming, retiring and restoring a vocabulary item", () => {
  test("a new name shows on every exercise that names the item", async () => {
    const renamed = await administer("renameVocabularyItem", {
      vocabulary: "equipment",
      id: KETTLEBELL,
      name: "Kettlebells",
      expectedVersion: 1,
    });

    expect(renamed).toMatchObject({ ok: true, value: { name: "Kettlebells", version: 2 } });
    expect(await swing()).toMatchObject({
      ok: true,
      value: {
        equipmentRequirement: {
          kind: "needs",
          needs: [[{ id: KETTLEBELL, name: "Kettlebells", retired: false }]],
        },
      },
    });
  });

  test("a retired item stays on its exercises, marked retired, until restored", async () => {
    const { version } = z
      .object({ version: z.number() })
      .parse(
        itemsOf(await vocabularies(), "equipment")?.find(({ name }) => name === "Kettlebells"),
      );

    const retired = await administer("retireVocabularyItem", {
      vocabulary: "equipment",
      id: KETTLEBELL,
      expectedVersion: version,
    });

    expect(retired).toMatchObject({ ok: true, value: { retired: true, version: version + 1 } });
    expect(await swing()).toMatchObject({
      value: { equipmentRequirement: { needs: [[{ id: KETTLEBELL, retired: true }]] } },
    });

    const restored = await administer("restoreVocabularyItem", {
      vocabulary: "equipment",
      id: KETTLEBELL,
      expectedVersion: version + 1,
    });

    expect(restored).toMatchObject({ ok: true, value: { retired: false, version: version + 2 } });
    expect(await swing()).toMatchObject({
      value: { equipmentRequirement: { needs: [[{ id: KETTLEBELL, retired: false }]] } },
    });
  });

  test("refuses a change made against a version other than the current one", async () => {
    const stale = await administer("retireVocabularyItem", {
      vocabulary: "equipment",
      id: KETTLEBELL,
      expectedVersion: 1,
    });

    expect(stale).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  test("refuses a name another item has, and an item not in the vocabulary", async () => {
    const [abWheel] = itemsOf(await vocabularies(), "equipment") ?? [];
    const taken = await administer("renameVocabularyItem", {
      vocabulary: "equipment",
      id: KETTLEBELL,
      name: abWheel?.name ?? "",
      expectedVersion: 4,
    });
    const elsewhere = await administer("retireVocabularyItem", {
      vocabulary: "family",
      id: KETTLEBELL,
      expectedVersion: 4,
    });

    expect(taken).toMatchObject({ ok: false, error: { code: "rule_violation" } });
    expect(elsewhere).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("who may administer the vocabularies", () => {
  test("refuses someone who is not an administrator", async () => {
    const listed = await as(user.id, "modules.training.listVocabularies", {});
    const added = await as(user.id, "modules.training.createVocabularyItem", {
      vocabulary: "equipment",
      id: ctx.ids.next(),
      name: "Sandbag",
    });

    expect(listed).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(added).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
