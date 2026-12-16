import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const GET_RECORDING = "modules.biometrics.getRecording";

/** Records weight and waist together; resolves to the recording's and readings' ids. */
async function recordBoth(userId: string) {
  const input = {
    id: ctx.ids.next(),
    takenAt: "2026-03-01T07:15:00.000Z",
    note: "Fasted",
    readings: [
      { id: ctx.ids.next(), measurement: "weight", value: { value: 82.4, unit: "kg" } },
      { id: ctx.ids.next(), measurement: "waist", value: { value: 90, unit: "cm" } },
    ],
  };
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    input,
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return { id: input.id, readings: input.readings.map(({ id }) => id) };
}

async function invokeOk(userId: string, capability: string, input: Record<string, unknown>) {
  const result = await ctx.dispatcher.invoke(capability, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`${capability} failed: ${result.error.code}`);
}

describe("modules.biometrics.getRecording", () => {
  test("gets the recording with its time, note, version and readings", async () => {
    const user = await ctx.createUser();
    const { id, readings } = await recordBoth(user.id);

    const result = await ctx.dispatcher.invoke(GET_RECORDING, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        id,
        takenAt: "2026-03-01T07:15:00.000Z",
        note: "Fasted",
        version: 1,
        readings: [
          {
            id: readings[0],
            measurement: "weight",
            value: { value: 82.4, unit: "kg" },
            version: 1,
          },
          { id: readings[1], measurement: "waist", value: { value: 90, unit: "cm" }, version: 1 },
        ],
      },
    });
  });

  test("reflects corrections to its time, note and readings, and removals of readings", async () => {
    const user = await ctx.createUser();
    const { id, readings } = await recordBoth(user.id);
    await invokeOk(user.id, "modules.biometrics.editRecording", {
      id,
      takenAt: "2026-02-28T20:00:00.000Z",
      note: null,
      expectedVersion: 1,
    });
    await invokeOk(user.id, "modules.biometrics.editReading", {
      id: readings[0],
      value: { value: 83, unit: "kg" },
      expectedVersion: 1,
    });
    await invokeOk(user.id, "modules.biometrics.deleteReading", {
      id: readings[1],
      expectedVersion: 1,
    });

    const result = await ctx.dispatcher.invoke(GET_RECORDING, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        takenAt: "2026-02-28T20:00:00.000Z",
        note: null,
        version: 2,
        readings: [{ id: readings[0], value: { value: 83, unit: "kg" }, version: 2 }],
      },
    });
    expect(result.ok && result.value).toMatchObject({ readings: { length: 1 } });
  });

  test("fails with not_found once its last reading is removed", async () => {
    const user = await ctx.createUser();
    const { id, readings } = await recordBoth(user.id);
    for (const reading of readings) {
      await invokeOk(user.id, "modules.biometrics.deleteReading", {
        id: reading,
        expectedVersion: 1,
      });
    }

    const result = await ctx.dispatcher.invoke(GET_RECORDING, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("hides another user's recording and an unknown id alike as not_found", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const { id } = await recordBoth(owner.id);

    const theirs = await ctx.dispatcher.invoke(GET_RECORDING, { id }, ctx.as.user(other.id));
    const unknown = await ctx.dispatcher.invoke(
      GET_RECORDING,
      { id: ctx.ids.next() },
      ctx.as.user(owner.id),
    );

    expect(theirs).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(unknown).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
