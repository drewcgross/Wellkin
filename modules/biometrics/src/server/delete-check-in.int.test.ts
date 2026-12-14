import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST = "modules.biometrics.listCheckIns";
const CREATE = "modules.biometrics.createCheckIn";
const DELETE = "modules.biometrics.deleteCheckIn";

const listed = z.object({ items: z.array(z.object({ id: z.string() })) });

async function listedIds(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listCheckIns failed: ${result.error.code}`);
  return listed.parse(result.value).items.map(({ id }) => id);
}

describe("modules.biometrics.deleteCheckIn", () => {
  test("deletes a check-in the user created", async () => {
    const user = await ctx.createUser();
    const id = ctx.ids.next();
    await ctx.dispatcher.invoke(
      CREATE,
      { id, name: "Evenings", members: ["weight"] },
      ctx.as.user(user.id),
    );

    const result = await ctx.dispatcher.invoke(
      DELETE,
      { id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({ ok: true, value: { id, version: 2 } });
    expect(await listedIds(user.id)).not.toContain(id);
  });

  test("fails with not_found once deleted, and with conflict against a stale version", async () => {
    const user = await ctx.createUser();
    const [daily, weekly] = await listedIds(user.id);
    await ctx.dispatcher.invoke(DELETE, { id: daily, expectedVersion: 1 }, ctx.as.user(user.id));

    const again = await ctx.dispatcher.invoke(
      DELETE,
      { id: daily, expectedVersion: 2 },
      ctx.as.user(user.id),
    );
    const stale = await ctx.dispatcher.invoke(
      DELETE,
      { id: weekly, expectedVersion: 3 },
      ctx.as.user(user.id),
    );

    expect(again).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(stale).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 1 } },
    });
  });
});
