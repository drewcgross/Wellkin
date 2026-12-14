import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Check-ins and tracking groups both name measures, but neither's members constrain or change the
// other's (spec #51, BIO-014).
const ctx = await createTestContext({ modules: [biometricsServer] });

const membersOf = z.object({
  items: z.array(z.object({ id: z.string(), members: z.array(z.string()) })),
});

async function list(capability: string, userId: string) {
  const result = await ctx.dispatcher.invoke(capability, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${capability} failed: ${result.error.code}`);
  return membersOf.parse(result.value).items;
}

async function invoke(capability: string, userId: string, input: Record<string, unknown>) {
  const result = await ctx.dispatcher.invoke(capability, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${capability} failed: ${result.error.code}`);
  return result.value;
}

/** A user with a check-in and a tracking group that both hold weight and waist. */
async function userWithBoth() {
  const user = await ctx.createUser();
  const checkIn = ctx.ids.next();
  const group = ctx.ids.next();
  const members = ["weight", "waist"];
  await invoke("modules.biometrics.createCheckIn", user.id, { id: checkIn, name: "Body", members });
  await invoke("modules.biometrics.createTrackingGroup", user.id, {
    id: group,
    name: "Body",
    members,
  });
  return { user, checkIn, group };
}

const checkInMembers = async (userId: string, id: string) =>
  (await list("modules.biometrics.listCheckIns", userId)).find((entry) => entry.id === id)?.members;
const groups = (userId: string) => list("modules.biometrics.listTrackingGroups", userId);

describe("check-ins and tracking groups", () => {
  test("changing or deleting a tracking group leaves check-ins as they were", async () => {
    const { user, checkIn, group } = await userWithBoth();

    await invoke("modules.biometrics.editTrackingGroup", user.id, {
      id: group,
      members: ["waist"],
      expectedVersion: 1,
    });
    expect(await checkInMembers(user.id, checkIn)).toEqual(["weight", "waist"]);

    await invoke("modules.biometrics.deleteTrackingGroup", user.id, {
      id: group,
      expectedVersion: 2,
    });
    expect(await checkInMembers(user.id, checkIn)).toEqual(["weight", "waist"]);
  });

  test("changing or deleting a check-in leaves tracking groups as they were", async () => {
    const { user, checkIn, group } = await userWithBoth();

    await invoke("modules.biometrics.editCheckIn", user.id, {
      id: checkIn,
      members: ["waist"],
      expectedVersion: 1,
    });
    expect(await groups(user.id)).toEqual([
      expect.objectContaining({ id: group, members: ["weight", "waist"] }),
    ]);

    await invoke("modules.biometrics.deleteCheckIn", user.id, { id: checkIn, expectedVersion: 2 });
    expect(await groups(user.id)).toEqual([
      expect.objectContaining({ id: group, members: ["weight", "waist"] }),
    ]);
  });

  test("a group may hold measures in no check-in, and a check-in measures in no group", async () => {
    const user = await ctx.createUser();

    await invoke("modules.biometrics.createTrackingGroup", user.id, {
      id: ctx.ids.next(),
      name: "Heart",
      members: ["resting-heart-rate"],
    });
    const checkIn = await invoke("modules.biometrics.createCheckIn", user.id, {
      id: ctx.ids.next(),
      name: "Body",
      members: ["weight"],
    });

    expect(checkIn).toMatchObject({ members: ["weight"] });
    expect(await groups(user.id)).toEqual([
      expect.objectContaining({ members: ["resting-heart-rate"] }),
    ]);
  });
});
