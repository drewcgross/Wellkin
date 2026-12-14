import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const REORDER = "modules.biometrics.reorderTrackingGroups";
const LIST = "modules.biometrics.listTrackingGroups";

const group = z.object({ id: z.string(), name: z.string(), version: z.number() });

async function createGroup(userId: string, name: string) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.createTrackingGroup",
    { id: ctx.ids.next(), name, members: [] },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`createTrackingGroup failed: ${result.error.code}`);
  return group.parse(result.value).id;
}

async function groupsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listTrackingGroups failed: ${result.error.code}`);
  return z.object({ items: z.array(group) }).parse(result.value).items;
}

describe("modules.biometrics.reorderTrackingGroups", () => {
  test("puts the groups in the order given; each one that moves gets a new version", async () => {
    const user = await ctx.createUser();
    const a = await createGroup(user.id, "A");
    const b = await createGroup(user.id, "B");
    const c = await createGroup(user.id, "C");

    const result = await ctx.dispatcher.invoke(REORDER, { ids: [c, b, a] }, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          { name: "C", version: 2 },
          { name: "B", version: 1 },
          { name: "A", version: 2 },
        ],
      },
    });
    expect((await groupsOf(user.id)).map(({ name }) => name)).toEqual(["C", "B", "A"]);
  });

  test("a new group is listed last after a reorder", async () => {
    const user = await ctx.createUser();
    const a = await createGroup(user.id, "A");
    const b = await createGroup(user.id, "B");
    await ctx.dispatcher.invoke(REORDER, { ids: [b, a] }, ctx.as.user(user.id));

    await createGroup(user.id, "C");

    expect((await groupsOf(user.id)).map(({ name }) => name)).toEqual(["B", "A", "C"]);
  });

  test("conflicts unless the ids are exactly the user's groups, each once", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const a = await createGroup(user.id, "A");
    const b = await createGroup(user.id, "B");
    const theirs = await createGroup(other.id, "Theirs");

    for (const ids of [[a], [a, b, b], [a, theirs], [b, a, theirs]]) {
      const result = await ctx.dispatcher.invoke(REORDER, { ids }, ctx.as.user(user.id));
      expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    }
    expect((await groupsOf(user.id)).map(({ name }) => name)).toEqual(["A", "B"]);
    expect((await groupsOf(other.id)).map(({ version }) => version)).toEqual([1]);
  });
});
