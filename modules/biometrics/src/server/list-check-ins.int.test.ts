import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST = "modules.biometrics.listCheckIns";
const EDIT = "modules.biometrics.editCheckIn";
const DELETE = "modules.biometrics.deleteCheckIn";

const checkIns = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string().nullable(),
      nameKey: z.string().nullable(),
      version: z.number(),
    }),
  ),
});

async function list(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listCheckIns failed: ${result.error.code}`);
  return checkIns.parse(result.value).items;
}

describe("modules.biometrics.listCheckIns", () => {
  test("provides daily, weekly and recovery check-ins to a user who has none", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            id: expect.any(String),
            name: null,
            nameKey: "modules.biometrics.checkIn.daily",
            description: null,
            descriptionKey: "modules.biometrics.checkIn.daily.description",
            members: ["weight", "resting-heart-rate"],
            version: 1,
          },
          {
            id: expect.any(String),
            name: null,
            nameKey: "modules.biometrics.checkIn.weekly",
            description: null,
            descriptionKey: "modules.biometrics.checkIn.weekly.description",
            members: ["weight", "body-fat", "waist", "hips"],
            version: 1,
          },
          {
            id: expect.any(String),
            name: null,
            nameKey: "modules.biometrics.checkIn.recovery",
            description: null,
            descriptionKey: "modules.biometrics.checkIn.recovery.description",
            members: ["resting-heart-rate", "heart-rate-variability", "resting-respiratory-rate"],
            version: 1,
          },
        ],
      },
    });
  });

  test("lists the same provided check-ins every time, before and after the user changes one", async () => {
    const user = await ctx.createUser();
    const first = await list(user.id);
    expect(await list(user.id)).toEqual(first);

    const [daily] = first;
    if (!daily) throw new Error("No daily check-in");
    const renamed = await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, name: "Mornings", expectedVersion: daily.version },
      ctx.as.user(user.id),
    );
    expect(renamed.ok).toBe(true);

    const after = await list(user.id);
    expect(after.map(({ id }) => id)).toEqual(first.map(({ id }) => id));
    expect(after[0]).toMatchObject({ id: daily.id, name: "Mornings", nameKey: null, version: 2 });
  });

  test("never provides a deleted provided check-in again", async () => {
    const user = await ctx.createUser();
    const [daily, weekly, recovery] = await list(user.id);
    if (!daily || !weekly || !recovery) throw new Error("Expected three provided check-ins");

    const deleted = await ctx.dispatcher.invoke(
      DELETE,
      { id: weekly.id, expectedVersion: weekly.version },
      ctx.as.user(user.id),
    );
    expect(deleted.ok).toBe(true);

    expect((await list(user.id)).map(({ id }) => id)).toEqual([daily.id, recovery.id]);
    expect((await list(user.id)).map(({ id }) => id)).toEqual([daily.id, recovery.id]);
  });

  test("gives each user their own check-ins", async () => {
    const [alice, bob] = [await ctx.createUser(), await ctx.createUser()];
    const [aliceDaily] = await list(alice.id);
    if (!aliceDaily) throw new Error("No daily check-in");
    await ctx.dispatcher.invoke(
      DELETE,
      { id: aliceDaily.id, expectedVersion: 1 },
      ctx.as.user(alice.id),
    );

    const bobs = await list(bob.id);

    expect(bobs).toHaveLength(3);
    expect(bobs.map(({ id }) => id)).not.toContain(aliceDaily.id);
    const touched = await ctx.dispatcher.invoke(
      EDIT,
      { id: bobs[0]?.id, name: "Mine", expectedVersion: 1 },
      ctx.as.user(alice.id),
    );
    expect(touched).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
