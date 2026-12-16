import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const GET_READING = "modules.biometrics.getReading";
const DELETE_READING = "modules.biometrics.deleteReading";

async function logWeight(userId: string, note: string | null = null) {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    RECORD,
    {
      id: ctx.ids.next(),
      takenAt: "2026-03-01T07:15:00.000Z",
      note,
      readings: [{ id, measurement: "weight", value: { value: 82.4, unit: "kg" } }],
    },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return id;
}

describe("modules.biometrics.getReading", () => {
  test("returns the user's reading as it is stored, with its definition and recording", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id, "Fasted");

    const result = await ctx.dispatcher.invoke(GET_READING, { id }, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        id,
        measurement: "weight",
        definition: expect.any(String),
        recording: { id: expect.any(String), version: 1 },
        value: { value: 82.4, unit: "kg" },
        takenAt: "2026-03-01T07:15:00.000Z",
        note: "Fasted",
        version: 1,
        createdAt: "2026-03-01T09:30:00.000Z",
        updatedAt: "2026-03-01T09:30:00.000Z",
      },
    });
  });

  test("returns not_found for an id with no reading", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      GET_READING,
      { id: ctx.ids.next() },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("returns not_found for another user's reading", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await logWeight(owner.id);

    const result = await ctx.dispatcher.invoke(GET_READING, { id }, ctx.as.user(other.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("returns not_found for a deleted reading", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);
    await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 1 }, ctx.as.user(user.id));

    const result = await ctx.dispatcher.invoke(GET_READING, { id }, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("rejects an id that is not a UUID as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(GET_READING, { id: "42" }, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path: ["id"] }] } },
    });
  });

  test("denies an agent principal, even on a user's own data", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(GET_READING, { id }, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
