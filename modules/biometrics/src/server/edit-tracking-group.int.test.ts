import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const EDIT = "modules.biometrics.editTrackingGroup";
const LIST = "modules.biometrics.listTrackingGroups";

const stored = z.object({ id: z.string(), version: z.number() });

async function createGroup(userId: string, name: string, members: string[]) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.createTrackingGroup",
    { id: ctx.ids.next(), name, members },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`createTrackingGroup failed: ${result.error.code}`);
  return stored.parse(result.value);
}

async function groupsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listTrackingGroups failed: ${result.error.code}`);
  return result.value;
}

describe("modules.biometrics.editTrackingGroup", () => {
  test("renames a group and sets its members in a new order, as a new version", async () => {
    const user = await ctx.createUser();
    const { id } = await createGroup(user.id, "Body", ["weight", "waist"]);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Shape", members: ["waist", "hips", "weight"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { id, name: "Shape", members: ["waist", "hips", "weight"], version: 2 },
    });
    expect(await groupsOf(user.id)).toEqual({ items: [result.ok && result.value] });
  });

  test("fields left out keep their value", async () => {
    const user = await ctx.createUser();
    const { id } = await createGroup(user.id, "Body", ["weight"]);

    const renamed = await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Shape", expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    const emptied = await ctx.dispatcher.invoke(
      EDIT,
      { id, members: [], expectedVersion: 2 },
      ctx.as.user(user.id),
    );

    expect(renamed).toMatchObject({ ok: true, value: { name: "Shape", members: ["weight"] } });
    expect(emptied).toMatchObject({ ok: true, value: { name: "Shape", members: [], version: 3 } });
  });

  test("a stale version conflicts and changes nothing", async () => {
    const user = await ctx.createUser();
    const { id } = await createGroup(user.id, "Body", ["weight"]);
    await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Shape", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Size", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await groupsOf(user.id)).toMatchObject({ items: [{ name: "Shape" }] });
  });

  test("a member must be a measurement the user can see", async () => {
    const user = await ctx.createUser();
    const { id } = await createGroup(user.id, "Body", ["weight"]);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, members: ["nope", "weight"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "members.0", rule: "unknown_measurement" }] },
      },
    });
  });

  test("another user's group is not found", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const { id } = await createGroup(owner.id, "Body", ["weight"]);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Mine", expectedVersion: 1 },
      ctx.as.user(other.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await groupsOf(owner.id)).toMatchObject({ items: [{ name: "Body" }] });
  });

  test("asks for something to change", async () => {
    const user = await ctx.createUser();
    const { id } = await createGroup(user.id, "Body", ["weight"]);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });
});
