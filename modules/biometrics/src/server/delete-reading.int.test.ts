import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const EDIT_RECORDING = "modules.biometrics.editRecording";
const EDIT_READING = "modules.biometrics.editReading";
const DELETE_READING = "modules.biometrics.deleteReading";
const LIST_READINGS = "modules.biometrics.listReadings";

/** Records a recording of `measurements`, each with a typical value; resolves to its ids. */
async function record(userId: string, measurements: ("weight" | "waist")[] = ["weight"]) {
  const value = { weight: { value: 82.4, unit: "kg" }, waist: { value: 90, unit: "cm" } };
  const input = {
    id: ctx.ids.next(),
    takenAt: "2026-03-01T07:15:00Z",
    readings: measurements.map((measurement) => ({
      id: ctx.ids.next(),
      measurement,
      value: value[measurement],
    })),
  };
  const result = await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(userId));
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return { input, recording: input.id, readings: input.readings.map(({ id }) => id) };
}

async function logWeight(userId: string) {
  return (await record(userId)).readings[0]!;
}

const kg83 = { value: 83, unit: "kg" };

async function readingIdsOf(userId: string) {
  const result = await ctx.dispatcher.invoke(
    LIST_READINGS,
    { measurement: "weight" },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return z
    .object({ items: z.array(z.object({ id: z.string() })) })
    .parse(result.value)
    .items.map(({ id }) => id);
}

describe("modules.biometrics.deleteReading", () => {
  test("deletes the reading, which then leaves the user's readings", async () => {
    const user = await ctx.createUser();
    const kept = await logWeight(user.id);
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({ ok: true, value: { id, version: 2, recordingDeleted: true } });
    expect(await readingIdsOf(user.id)).toEqual([kept]);
  });

  test("keeps the recording while it has another reading", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const { recording, readings } = await record(user.id, ["weight", "waist"]);

    const result = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id: readings[1], expectedVersion: 1 },
      as,
    );
    const corrected = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id: recording, note: "Still here", expectedVersion: 1 },
      as,
    );

    expect(result).toMatchObject({ ok: true, value: { recordingDeleted: false } });
    expect(corrected).toMatchObject({ ok: true, value: { readings: [{ id: readings[0] }] } });
  });

  test("deletes the recording with its last reading", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const { input, recording, readings } = await record(user.id, ["weight", "waist"]);
    await ctx.dispatcher.invoke(DELETE_READING, { id: readings[0], expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id: readings[1], expectedVersion: 1 },
      as,
    );
    const corrected = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id: recording, note: "Gone", expectedVersion: 1 },
      as,
    );
    const replayed = await ctx.dispatcher.invoke(RECORD, input, as);

    expect(result).toMatchObject({ ok: true, value: { recordingDeleted: true } });
    expect(corrected).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(replayed).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  test("returns conflict for a stale expectedVersion, keeping the reading", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await logWeight(user.id);
    await ctx.dispatcher.invoke(EDIT_READING, { id, value: kg83, expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 1 }, as);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await readingIdsOf(user.id)).toEqual([id]);
  });

  test("returns not_found for a reading already deleted", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await logWeight(user.id);
    await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 1 }, as);

    const again = await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 2 }, as);

    expect(again).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("returns not_found for another user's reading, keeping it", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await logWeight(owner.id);

    const result = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id, expectedVersion: 1 },
      ctx.as.user(other.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await readingIdsOf(owner.id)).toEqual([id]);
  });

  test.each([
    ["a missing expectedVersion", {}, ["expectedVersion"]],
    ["a zero expectedVersion", { expectedVersion: 0 }, ["expectedVersion"]],
  ])("rejects %s as invalid_input on that field", async (_, overrides, path) => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id, ...overrides },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
  });

  test("denies an agent principal, even on a user's own data, keeping the reading", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      DELETE_READING,
      { id, expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await readingIdsOf(user.id)).toEqual([id]);
  });

  test("over HTTP, answers 200 when deleted and 409 when stale", async () => {
    const user = await ctx.createUser();
    const post = (body: unknown) =>
      ctx.app.request("/api/capabilities/modules/biometrics/deleteReading", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify(body),
      });
    const stale = await logWeight(user.id);
    await ctx.dispatcher.invoke(
      EDIT_READING,
      { id: stale, value: kg83, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const deleted = await post({ id: await logWeight(user.id), expectedVersion: 1 });
    const conflict = await post({ id: stale, expectedVersion: 1 });

    expect([deleted.status, conflict.status]).toEqual([200, 409]);
  });
});

// History has no read capability in v1, so this reads the history table directly: it is the
// pattern's only observable outcome.
describe("reading history of a delete", () => {
  test("records the soft delete as a snapshot with its deleted time, by the principal", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 1 }, ctx.as.user(user.id));

    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_id, snapshot ->> 'version' AS version,
             snapshot ->> 'deleted_at' AS deleted_at
      FROM mod_biometrics.reading_history WHERE entity_id = ${id} ORDER BY history_id
    `);
    expect(rows).toEqual([
      { op: "insert", principal_id: user.id, version: "1", deleted_at: null },
      {
        op: "update",
        principal_id: user.id,
        version: "2",
        deleted_at: "2026-03-01T09:30:00+00:00",
      },
    ]);
  });
});
