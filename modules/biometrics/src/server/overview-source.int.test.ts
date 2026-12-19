import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const GET = "modules.biometrics.getOverviewSource";
const SET = "modules.biometrics.setOverviewSource";

const group = z.object({ id: z.string(), version: z.number() });

async function createGroup(userId: string, name: string) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.createTrackingGroup",
    { id: ctx.ids.next(), name, members: ["weight"] },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`createTrackingGroup failed: ${result.error.code}`);
  return group.parse(result.value);
}

async function sourceOf(userId: string) {
  const result = await ctx.dispatcher.invoke(GET, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`getOverviewSource failed: ${result.error.code}`);
  return result.value;
}

const choose = (userId: string, trackingGroup: string | null) =>
  ctx.dispatcher.invoke(SET, { trackingGroup }, ctx.as.user(userId));

describe("modules.biometrics.getOverviewSource", () => {
  test("is the most recently recorded until the user chooses", async () => {
    const user = await ctx.createUser();
    await createGroup(user.id, "Heart");

    expect(await sourceOf(user.id)).toEqual({ trackingGroup: null });
  });

  test("reads back as the most recently recorded once the chosen tracking group is deleted", async () => {
    const user = await ctx.createUser();
    const heart = await createGroup(user.id, "Heart");
    await choose(user.id, heart.id);

    const deleted = await ctx.dispatcher.invoke(
      "modules.biometrics.deleteTrackingGroup",
      { id: heart.id, expectedVersion: heart.version },
      ctx.as.user(user.id),
    );

    expect(deleted.ok).toBe(true);
    expect(await sourceOf(user.id)).toEqual({ trackingGroup: null });
  });
});

describe("modules.biometrics.setOverviewSource", () => {
  test("a chosen tracking group is returned and read back", async () => {
    const user = await ctx.createUser();
    const heart = await createGroup(user.id, "Heart");

    expect(await choose(user.id, heart.id)).toMatchObject({
      ok: true,
      value: { trackingGroup: heart.id },
    });
    expect(await sourceOf(user.id)).toEqual({ trackingGroup: heart.id });
  });

  test("the last choice wins, the most recently recorded included", async () => {
    const user = await ctx.createUser();
    const heart = await createGroup(user.id, "Heart");
    const sleep = await createGroup(user.id, "Sleep");

    await choose(user.id, heart.id);
    await choose(user.id, sleep.id);
    expect(await sourceOf(user.id)).toEqual({ trackingGroup: sleep.id });

    expect(await choose(user.id, null)).toMatchObject({ ok: true, value: { trackingGroup: null } });
    expect(await sourceOf(user.id)).toEqual({ trackingGroup: null });
  });

  test("another user's tracking group, an unknown id or a deleted one is not_found, and the choice stands", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const heart = await createGroup(user.id, "Heart");
    const gone = await createGroup(user.id, "Gone");
    await ctx.dispatcher.invoke(
      "modules.biometrics.deleteTrackingGroup",
      { id: gone.id, expectedVersion: gone.version },
      ctx.as.user(user.id),
    );
    const theirs = await createGroup(other.id, "Theirs");
    await choose(user.id, heart.id);

    for (const id of [theirs.id, ctx.ids.next(), gone.id]) {
      expect(await choose(user.id, id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
    expect(await sourceOf(user.id)).toEqual({ trackingGroup: heart.id });
  });

  test("one user's choice is not another's", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const heart = await createGroup(user.id, "Heart");
    const theirs = await createGroup(other.id, "Theirs");

    await choose(user.id, heart.id);
    expect(await sourceOf(other.id)).toEqual({ trackingGroup: null });

    await choose(other.id, theirs.id);
    expect(await sourceOf(user.id)).toEqual({ trackingGroup: heart.id });
    expect(await sourceOf(other.id)).toEqual({ trackingGroup: theirs.id });
  });

  test("rejects an id that is not a UUID", async () => {
    const user = await ctx.createUser();

    expect(await choose(user.id, "heart")).toMatchObject({
      ok: false,
      error: { code: "invalid_input" },
    });
  });
});
