import { runSeed } from "@wellkin/core/seed";
import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { writeSeedTrackingGroups } from "../seed/write-sets.ts";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const CREATE = "modules.biometrics.createTrackingGroup";
const LIST = "modules.biometrics.listTrackingGroups";

const group = z.object({
  id: z.string(),
  name: z.string(),
  members: z.array(z.string()),
  version: z.number(),
});

async function groupsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listTrackingGroups failed: ${result.error.code}`);
  return z.object({ items: z.array(group) }).parse(result.value).items;
}

const create = (userId: string, input: { id?: string; name: string; members: string[] }) =>
  ctx.dispatcher.invoke(CREATE, { id: ctx.ids.next(), ...input }, ctx.as.user(userId));

describe("modules.biometrics.createTrackingGroup", () => {
  test("creates a named group with its members in order, listed after the user's others", async () => {
    const user = await ctx.createUser();
    await create(user.id, { name: "Heart", members: ["resting-heart-rate"] });

    const result = await create(user.id, {
      name: "  Body  ",
      members: ["waist", "weight", "body-fat"],
    });

    expect(result).toMatchObject({
      ok: true,
      value: { name: "Body", members: ["waist", "weight", "body-fat"], version: 1 },
      meta: { outcome: "created" },
    });
    expect((await groupsOf(user.id)).map(({ name }) => name)).toEqual(["Heart", "Body"]);
  });

  test("a group may have no members yet", async () => {
    const user = await ctx.createUser();

    const result = await create(user.id, { name: "Later", members: [] });

    expect(result).toMatchObject({ ok: true, value: { members: [] } });
  });

  test("a retry replays; different input under the same id conflicts; another user's id is not found", async () => {
    const user = await ctx.createUser();
    const id = ctx.ids.next();
    await create(user.id, { id, name: "Body", members: ["weight"] });

    const retried = await create(user.id, { id, name: "Body", members: ["weight"] });
    const changed = await create(user.id, { id, name: "Body", members: ["waist"] });
    const otherUser = await create((await ctx.createUser()).id, {
      id,
      name: "Body",
      members: ["weight"],
    });

    expect(retried).toMatchObject({ ok: true, meta: { outcome: "replayed" } });
    expect(changed).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(otherUser).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await groupsOf(user.id)).toHaveLength(1);
  });

  test("a member must be a measure the user can see", async () => {
    const user = await ctx.createUser();

    const result = await create(user.id, { name: "Body", members: ["weight", "no-such-measure"] });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "members.1", rule: "unknown_measure" }] },
      },
    });
    expect(await groupsOf(user.id)).toEqual([]);
  });

  test("a derived measure may be a member: the user sees it, though it can't be recorded", async () => {
    const user = await ctx.createUser();

    const result = await create(user.id, { name: "Body", members: ["weight", "bmi"] });

    expect(result).toMatchObject({ ok: true, value: { members: ["weight", "bmi"] } });
    expect(await groupsOf(user.id)).toEqual([
      expect.objectContaining({ members: ["weight", "bmi"] }),
    ]);
  });

  test("the user's own custom measure may be a member; another user's is unknown to them", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const custom = ctx.ids.next();
    const created = await ctx.dispatcher.invoke(
      "modules.biometrics.createMeasure",
      { id: custom, name: "Shoulder reach", description: "", dimension: "length" },
      ctx.as.user(owner.id),
    );
    expect(created).toMatchObject({ ok: true });

    const own = await create(owner.id, { name: "Mine", members: ["weight", custom] });
    const others = await create(other.id, { name: "Theirs", members: ["weight", custom] });

    expect(own).toMatchObject({ ok: true, value: { members: ["weight", custom] } });
    expect(others).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "members.1", rule: "unknown_measure" }] },
      },
    });
    expect(await groupsOf(other.id)).toEqual([]);
  });

  test("rejects a blank name or a repeated member", async () => {
    const user = await ctx.createUser();

    const blank = await create(user.id, { name: "  ", members: [] });
    const repeated = await create(user.id, { name: "Body", members: ["weight", "weight"] });

    expect(blank).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    expect(repeated).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("a user has at most 50 groups", async () => {
    const user = await ctx.createUser();
    const otherUser = await ctx.createUser();
    // The first 49 seeded, so only the last two creates go through the capability.
    await runSeed(ctx.db, ctx.ids, ctx.clock, (tx) =>
      writeSeedTrackingGroups(
        tx,
        user.id,
        Array.from({ length: 49 }, (_, index) => ({
          id: ctx.ids.next(),
          name: `Group ${index}`,
          members: [],
        })),
        ctx.clock.now(),
      ),
    );

    const last = await create(user.id, { name: "The fiftieth", members: [] });
    const beyond = await create(user.id, { name: "One more", members: [] });
    const theirs = await create(otherUser.id, { name: "Body", members: [] });

    expect(last).toMatchObject({ ok: true });
    expect(beyond).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "id", rule: "too_many" }] },
      },
    });
    expect(theirs).toMatchObject({ ok: true });
    expect(await groupsOf(user.id)).toHaveLength(50);
  });

  test("groups are the user's own", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    await create(owner.id, { name: "Body", members: ["weight"] });

    expect(await groupsOf(other.id)).toEqual([]);
  });
});
