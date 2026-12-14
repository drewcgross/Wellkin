import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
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

  test("a retry replays; different input under the same id conflicts", async () => {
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
    expect(otherUser).toMatchObject({ ok: false, error: { code: "conflict" } });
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

  test("the user's own custom measure may be a member; another user's may not", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const customOf = async (userId: string) => {
      const id = ctx.ids.next();
      const made = await ctx.dispatcher.invoke(
        "modules.biometrics.createMeasure",
        { id, name: "Grip", description: "", dimension: "mass" },
        ctx.as.user(userId),
      );
      if (!made.ok) throw new Error(`createMeasure failed: ${made.error.code}`);
      return id;
    };
    const own = await customOf(user.id);
    const theirs = await customOf(other.id);

    const created = await create(user.id, { name: "Hands", members: [own] });
    const refused = await create(user.id, { name: "Theirs", members: [theirs] });

    expect(created).toMatchObject({ ok: true, value: { members: [own] } });
    expect(refused).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "members.0", rule: "unknown_measure" }] },
      },
    });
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
    for (let index = 0; index < 50; index += 1) {
      await create(user.id, { name: `Group ${index}`, members: [] });
    }

    const result = await create(user.id, { name: "One more", members: [] });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "id", rule: "too_many" }] },
      },
    });
  });

  test("groups are the user's own", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    await create(owner.id, { name: "Body", members: ["weight"] });

    expect(await groupsOf(other.id)).toEqual([]);
  });
});
