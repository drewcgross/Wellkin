import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const DELETE = "modules.biometrics.deleteTrackingGroup";
const LIST = "modules.biometrics.listTrackingGroups";

const stored = z.object({ id: z.string(), version: z.number() });
const listed = z.object({ items: z.array(z.object({ name: z.string() })) });

async function createGroup(userId: string, name: string) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.createTrackingGroup",
    { id: ctx.ids.next(), name, members: ["weight"] },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`createTrackingGroup failed: ${result.error.code}`);
  return stored.parse(result.value);
}

async function namesOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listTrackingGroups failed: ${result.error.code}`);
  return listed.parse(result.value).items.map(({ name }) => name);
}

describe("modules.biometrics.deleteTrackingGroup", () => {
  test("deletes a group, keeping it in history", async () => {
    const user = await ctx.createUser();
    await createGroup(user.id, "Heart");
    const { id } = await createGroup(user.id, "Body");

    const result = await ctx.dispatcher.invoke(
      DELETE,
      { id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { id, version: 2 } });
    expect(await namesOf(user.id)).toEqual(["Heart"]);
    const history = await ctx.db.execute(sql`
      SELECT op, snapshot ->> 'version' AS version, snapshot ->> 'deleted_at' IS NOT NULL AS deleted
      FROM mod_biometrics.tracking_group_history WHERE entity_id = ${id} ORDER BY (snapshot ->> 'version')::int
    `);
    expect(history.rows).toEqual([
      { op: "insert", version: "1", deleted: false },
      { op: "update", version: "2", deleted: true },
    ]);
  });

  test("deleting again, a stale version or another user's group fails", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const { id } = await createGroup(owner.id, "Body");

    const theirs = await ctx.dispatcher.invoke(
      DELETE,
      { id, expectedVersion: 1 },
      ctx.as.user(other.id),
    );
    const stale = await ctx.dispatcher.invoke(
      DELETE,
      { id, expectedVersion: 2 },
      ctx.as.user(owner.id),
    );
    await ctx.dispatcher.invoke(DELETE, { id, expectedVersion: 1 }, ctx.as.user(owner.id));
    const again = await ctx.dispatcher.invoke(
      DELETE,
      { id, expectedVersion: 2 },
      ctx.as.user(owner.id),
    );

    expect(theirs).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(stale).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(again).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
