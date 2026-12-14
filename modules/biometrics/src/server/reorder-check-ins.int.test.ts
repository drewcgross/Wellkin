import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST = "modules.biometrics.listCheckIns";
const REORDER = "modules.biometrics.reorderCheckIns";
const CREATE = "modules.biometrics.createCheckIn";
const DELETE = "modules.biometrics.deleteCheckIn";

const listed = z.object({ items: z.array(z.object({ id: z.string(), version: z.number() })) });

async function list(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listCheckIns failed: ${result.error.code}`);
  return listed.parse(result.value).items;
}

describe("modules.biometrics.reorderCheckIns", () => {
  test("puts the check-ins in the given order, a new version for each that moves", async () => {
    const user = await ctx.createUser();
    const [daily, weekly, recovery] = (await list(user.id)).map(({ id }) => id);

    const result = await ctx.dispatcher.invoke(
      REORDER,
      { ids: [recovery, weekly, daily] },
      ctx.as.user(user.id),
    );

    const reordered = [
      { id: recovery, version: 2 },
      { id: weekly, version: 1 },
      { id: daily, version: 2 },
    ];
    expect(result).toMatchObject({ ok: true, value: { items: reordered } });
    expect(await list(user.id)).toEqual(reordered);
  });

  test("keeps a created check-in after the reordered ones", async () => {
    const user = await ctx.createUser();
    const [daily, weekly, recovery] = (await list(user.id)).map(({ id }) => id);
    await ctx.dispatcher.invoke(REORDER, { ids: [weekly, recovery, daily] }, ctx.as.user(user.id));
    const created = ctx.ids.next();
    await ctx.dispatcher.invoke(
      CREATE,
      { id: created, name: "Evenings", members: [] },
      ctx.as.user(user.id),
    );

    expect((await list(user.id)).map(({ id }) => id)).toEqual([weekly, recovery, daily, created]);
  });

  test("fails with conflict when the ids are not exactly the user's check-ins", async () => {
    const user = await ctx.createUser();
    const [daily, weekly, recovery] = (await list(user.id)).map(({ id }) => id);
    if (!daily || !weekly || !recovery) throw new Error("Expected three provided check-ins");
    await ctx.dispatcher.invoke(DELETE, { id: weekly, expectedVersion: 1 }, ctx.as.user(user.id));
    const someoneElses = (await list((await ctx.createUser()).id))[0]?.id;

    for (const ids of [[daily, weekly, recovery], [daily], [daily, daily], [daily, someoneElses]]) {
      const result = await ctx.dispatcher.invoke(REORDER, { ids }, ctx.as.user(user.id));
      expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    }
    expect((await list(user.id)).map(({ id }) => id)).toEqual([daily, recovery]);
  });
});
