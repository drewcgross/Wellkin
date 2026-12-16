import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";
import {
  writeSeedCheckIns,
  writeSeedMeasurements,
  writeSeedTrackingGroups,
} from "../../seed-server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const listed = async (capability: string, userId: string) => {
  const result = await ctx.dispatcher.invoke(capability, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${capability} failed: ${result.error.code}`);
  return z.object({ items: z.array(z.unknown()) }).parse(result.value).items;
};

const named = (count: number, name: string) =>
  Array.from({ length: count }, (_, index) => ({
    id: ctx.ids.next(),
    name: `${name} ${index}`,
    members: [],
  }));

describe("seed writers for what a user makes", () => {
  test("store what the module then lists as the user's own", async () => {
    const user = await ctx.createUser();
    const measurementId = ctx.ids.next();

    await ctx.seed(async (tx) => {
      await writeSeedMeasurements(
        tx,
        user.id,
        [{ id: measurementId, name: " Shoulder reach ", description: "", dimension: "length" }],
        ctx.clock.now(),
        ctx.ids,
      );
      await writeSeedCheckIns(
        tx,
        user.id,
        [{ id: ctx.ids.next(), name: "After a run", members: ["weight", "waist"] }],
        ctx.clock.now(),
      );
      await writeSeedTrackingGroups(
        tx,
        user.id,
        [{ id: ctx.ids.next(), name: "Body", members: ["weight"] }],
        ctx.clock.now(),
      );
    });

    expect(await listed("modules.biometrics.listMeasurements", user.id)).toContainEqual(
      expect.objectContaining({ id: measurementId, name: "Shoulder reach", canonicalUnit: "cm" }),
    );
    expect((await listed("modules.biometrics.listCheckIns", user.id)).at(-1)).toMatchObject({
      name: "After a run",
      members: ["weight", "waist"],
    });
    expect(await listed("modules.biometrics.listTrackingGroups", user.id)).toEqual([
      expect.objectContaining({ name: "Body", members: ["weight"], version: 1 }),
    ]);
  });

  test("refuse to take a user past a limit, storing nothing", async () => {
    const user = await ctx.createUser();
    const measurements = Array.from({ length: 101 }, (_, index) => ({
      id: ctx.ids.next(),
      name: `Measurement ${index}`,
      description: "",
      dimension: "length" as const,
    }));

    await expect(
      ctx.seed((tx) => writeSeedMeasurements(tx, user.id, measurements, ctx.clock.now(), ctx.ids)),
    ).rejects.toThrow(/past 100/);
    // Three provided check-ins plus 48 is one too many.
    await expect(
      ctx.seed((tx) => writeSeedCheckIns(tx, user.id, named(48, "Check-in"), ctx.clock.now())),
    ).rejects.toThrow(/past 50/);
    await expect(
      ctx.seed((tx) => writeSeedTrackingGroups(tx, user.id, named(51, "Group"), ctx.clock.now())),
    ).rejects.toThrow(/past 50/);
    expect(await listed("modules.biometrics.listTrackingGroups", user.id)).toEqual([]);
  });

  test("refuse what a create would refuse", async () => {
    const user = await ctx.createUser();

    await expect(
      ctx.seed((tx) =>
        writeSeedMeasurements(
          tx,
          user.id,
          [{ id: ctx.ids.next(), name: "  ", description: "", dimension: "length" }],
          ctx.clock.now(),
          ctx.ids,
        ),
      ),
    ).rejects.toThrow(/breaks a rule/);
    await expect(
      ctx.seed((tx) =>
        writeSeedTrackingGroups(
          tx,
          user.id,
          [{ id: ctx.ids.next(), name: "x".repeat(101), members: [] }],
          ctx.clock.now(),
        ),
      ),
    ).rejects.toThrow(/breaks a rule/);
  });
});
