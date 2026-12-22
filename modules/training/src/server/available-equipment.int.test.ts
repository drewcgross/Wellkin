import { grantAdministrator } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { BASELINE } from "../baseline/catalogue.ts";
import { writeSeedVocabulary } from "../seed/write-exercises.ts";
import { baselineId } from "./import-baseline.ts";
import { equipment } from "./schema.ts";

// Equipment is arranged with the module's seed writer, and retired in the seed transaction, as an
// administrator will. Every migrate also imports the shipped baseline's equipment, so these are
// named apart from it.
const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");

const items = {
  sled: { id: ctx.ids.next(), name: "Sled" },
  box: { id: ctx.ids.next(), name: "Plyo box" },
  sandbag: { id: ctx.ids.next(), name: "Sandbag" },
  vest: { id: ctx.ids.next(), name: "Weight vest" },
};
await ctx.seed(async (tx) => {
  await writeSeedVocabulary(tx, "equipment", Object.values(items), now);
  await tx.update(equipment).set({ retiredAt: now }).where(eq(equipment.id, items.vest.id));
});
const item = ({ id, name }: { id: string; name: string }, retired = false) => ({
  id,
  name,
  retired,
});

const invoke = (id: string, input: object, userId: string) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const read = (userId: string) => invoke("modules.training.getAvailableEquipment", {}, userId);
const save = (userId: string, available: object, expectedVersion: number) =>
  invoke("modules.training.setAvailableEquipment", { available, expectedVersion }, userId);

describe("available equipment", () => {
  test("is not set up until the user first saves it", async () => {
    const user = await ctx.createUser();
    expect(await read(user.id)).toEqual({
      ok: true,
      value: { available: { kind: "notSetUp" }, version: 0 },
    });
  });

  test("a user lists equipment, says they have none, and clears it back to not set up", async () => {
    const user = await ctx.createUser();
    const listed = await save(
      user.id,
      { kind: "items", items: [items.sandbag.id, items.sled.id, items.sandbag.id] },
      0,
    );
    expect(listed).toEqual({
      ok: true,
      value: {
        available: { kind: "items", items: [item(items.sandbag), item(items.sled)] },
        version: 1,
      },
    });
    expect(await read(user.id)).toEqual(listed);

    expect(await save(user.id, { kind: "none" }, 1)).toEqual({
      ok: true,
      value: { available: { kind: "none" }, version: 2 },
    });
    expect(await save(user.id, { kind: "notSetUp" }, 2)).toEqual({
      ok: true,
      value: { available: { kind: "notSetUp" }, version: 3 },
    });
    expect(await read(user.id)).toEqual({
      ok: true,
      value: { available: { kind: "notSetUp" }, version: 3 },
    });
  });

  test("a save over a version the user didn't read fails with conflict", async () => {
    const user = await ctx.createUser();
    await save(user.id, { kind: "none" }, 0);
    expect(await save(user.id, { kind: "items", items: [items.box.id] }, 0)).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
    expect(await save(user.id, { kind: "notSetUp" }, 5)).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
    expect(await read(user.id)).toMatchObject({ value: { available: { kind: "none" } } });
  });

  test("retired equipment stays listed, but can't be newly added", async () => {
    const user = await ctx.createUser();
    expect(await save(user.id, { kind: "items", items: [items.vest.id] }, 0)).toMatchObject({
      ok: false,
      error: { code: "rule_violation" },
    });
    await ctx.seed(async (tx) => {
      await tx.update(equipment).set({ retiredAt: null }).where(eq(equipment.id, items.vest.id));
    });
    await save(user.id, { kind: "items", items: [items.vest.id] }, 0);
    await ctx.seed(async (tx) => {
      await tx.update(equipment).set({ retiredAt: now }).where(eq(equipment.id, items.vest.id));
    });

    expect(await read(user.id)).toMatchObject({
      value: { available: { kind: "items", items: [item(items.vest, true)] } },
    });
    expect(
      await save(user.id, { kind: "items", items: [items.vest.id, items.box.id] }, 1),
    ).toMatchObject({
      ok: true,
      value: { available: { items: [item(items.box), item(items.vest, true)] } },
    });
  });

  test("equipment that doesn't exist is refused", async () => {
    const user = await ctx.createUser();
    expect(await save(user.id, { kind: "items", items: [ctx.ids.next()] }, 0)).toMatchObject({
      ok: false,
      error: { code: "rule_violation" },
    });
  });

  test("is private: other users, administrators included, only ever see their own", async () => {
    const user = await ctx.createUser();
    const administrator = await ctx.createUser();
    await grantAdministrator(ctx.db, ctx, {
      userId: administrator.id,
      grantedBy: { kind: "system", id: "operator" },
    });
    await save(user.id, { kind: "items", items: [items.sled.id] }, 0);

    for (const other of [administrator.id, (await ctx.createUser()).id]) {
      expect(await read(other)).toEqual({
        ok: true,
        value: { available: { kind: "notSetUp" }, version: 0 },
      });
    }
  });

  test("the equipment offered to choose from is every item not retired, by name", async () => {
    const user = await ctx.createUser();
    const result = await invoke("modules.training.listEquipment", {}, user.id);
    const offered = z
      .object({ items: z.array(z.looseObject({ id: z.string() })) })
      .parse(result.ok ? result.value : null).items;
    const own = new Set(Object.values(items).map(({ id }) => id));

    expect(offered.filter(({ id }) => own.has(id))).toEqual([
      item(items.box),
      item(items.sandbag),
      item(items.sled),
    ]);
    expect(offered.map(({ id }) => id)).toEqual(
      expect.arrayContaining(BASELINE.equipment.map(({ key }) => baselineId("equipment", key))),
    );
  });
});
