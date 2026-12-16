import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const DELETE_RECORDING = "modules.biometrics.deleteRecording";
const EDIT_RECORDING = "modules.biometrics.editRecording";
const GET_READING = "modules.biometrics.getReading";
const LIST_READINGS = "modules.biometrics.listReadings";

async function recordBoth(userId: string) {
  const input = {
    id: ctx.ids.next(),
    takenAt: "2026-03-01T07:15:00.000Z",
    readings: [
      { id: ctx.ids.next(), measurement: "weight", value: { value: 82.4, unit: "kg" } },
      { id: ctx.ids.next(), measurement: "waist", value: { value: 90, unit: "cm" } },
    ],
  };
  const result = await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return input;
}

async function countOf(userId: string, measurement: string) {
  const result = await ctx.dispatcher.invoke(LIST_READINGS, { measurement }, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return z.object({ items: z.array(z.unknown()) }).parse(result.value).items.length;
}

describe("modules.biometrics.deleteRecording", () => {
  test("deletes the recording and every reading in it", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    await recordBoth(user.id); // kept: its readings stay
    const { id, readings } = await recordBoth(user.id);

    const result = await ctx.dispatcher.invoke(DELETE_RECORDING, { id, expectedVersion: 1 }, as);
    const reading = await ctx.dispatcher.invoke(GET_READING, { id: readings[0]!.id }, as);

    expect(result).toEqual({ ok: true, value: { id, version: 2 } });
    expect(reading).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect([await countOf(user.id, "weight"), await countOf(user.id, "waist")]).toEqual([1, 1]);
  });

  test("returns conflict for a stale expectedVersion, keeping the recording", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const { id } = await recordBoth(user.id);
    await ctx.dispatcher.invoke(EDIT_RECORDING, { id, note: "Edited", expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(DELETE_RECORDING, { id, expectedVersion: 1 }, as);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await countOf(user.id, "weight")).toBe(1);
  });

  test("returns not_found for another user's or an already deleted recording", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const { id } = await recordBoth(owner.id);

    const notMine = await ctx.dispatcher.invoke(
      DELETE_RECORDING,
      { id, expectedVersion: 1 },
      ctx.as.user(other.id),
    );
    await ctx.dispatcher.invoke(
      DELETE_RECORDING,
      { id, expectedVersion: 1 },
      ctx.as.user(owner.id),
    );
    const again = await ctx.dispatcher.invoke(
      DELETE_RECORDING,
      { id, expectedVersion: 2 },
      ctx.as.user(owner.id),
    );

    expect([notMine, again]).toMatchObject([
      { error: { code: "not_found" } },
      { error: { code: "not_found" } },
    ]);
  });

  test("denies an agent principal, keeping the recording", async () => {
    const user = await ctx.createUser();
    const { id } = await recordBoth(user.id);

    const result = await ctx.dispatcher.invoke(
      DELETE_RECORDING,
      { id, expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await countOf(user.id, "weight")).toBe(1);
  });
});
