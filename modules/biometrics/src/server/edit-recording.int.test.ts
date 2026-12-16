import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const EDIT_RECORDING = "modules.biometrics.editRecording";
const DELETE_RECORDING = "modules.biometrics.deleteRecording";
const LIST_READINGS = "modules.biometrics.listReadings";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";

/** Records weight and waist together; resolves to the recording's id. */
async function recordBoth(userId: string, takenAt = TAKEN_AT) {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    RECORD,
    {
      id,
      takenAt,
      note: "Fasted",
      readings: [
        { id: ctx.ids.next(), measurement: "weight", value: { value: 82.4, unit: "kg" } },
        { id: ctx.ids.next(), measurement: "waist", value: { value: 90, unit: "cm" } },
      ],
    },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return id;
}

async function readingsOf(userId: string, measurement: string, limit?: number) {
  const result = await ctx.dispatcher.invoke(
    LIST_READINGS,
    { measurement, limit },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return z.object({ items: z.array(z.unknown()) }).parse(result.value).items;
}

function ruleViolation(field: string, rule: string) {
  return {
    ok: false,
    error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
  };
}

describe("modules.biometrics.editRecording", () => {
  test("corrects the time and note of every reading in the recording, leaving the readings' versions", async () => {
    const user = await ctx.createUser();
    const id = await recordBoth(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, takenAt: "2026-02-28T20:00:00.000Z", note: "  Evening ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const corrected = { takenAt: "2026-02-28T20:00:00.000Z", note: "Evening" };
    const inRecording = { ...corrected, recording: { id, version: 2 }, version: 1 };
    expect(result).toMatchObject({
      ok: true,
      value: { id, ...corrected, version: 2, readings: [inRecording, inRecording] },
    });
    expect(await readingsOf(user.id, "weight")).toMatchObject([inRecording]);
    expect(await readingsOf(user.id, "waist")).toMatchObject([inRecording]);
  });

  test("leaves fields it is not given as they were, and clears the note with null", async () => {
    const user = await ctx.createUser();
    const id = await recordBoth(user.id);

    await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, note: null, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(await readingsOf(user.id, "weight")).toMatchObject([{ takenAt: TAKEN_AT, note: null }]);
  });

  test("decides the latest reading by when it was collected, never by when it was entered or corrected", async () => {
    const user = await ctx.createUser();
    const today = await recordBoth(user.id);
    const backdated = await recordBoth(user.id, "2026-02-20T08:00:00.000Z");

    const latestBefore = await readingsOf(user.id, "weight", 1);
    await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id: today, takenAt: "2026-02-10T08:00:00.000Z", expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    const latestAfter = await readingsOf(user.id, "weight", 1);

    expect(latestBefore).toMatchObject([{ recording: { id: today } }]);
    expect(latestAfter).toMatchObject([{ recording: { id: backdated } }]);
  });

  test("returns conflict for a stale expectedVersion, keeping the newer data", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await recordBoth(user.id);
    await ctx.dispatcher.invoke(EDIT_RECORDING, { id, note: "Newer", expectedVersion: 1 }, as);

    const stale = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, note: "Older", expectedVersion: 1 },
      as,
    );

    expect(stale).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await readingsOf(user.id, "weight")).toMatchObject([{ note: "Newer" }]);
  });

  test("returns not_found for another user's or a deleted recording", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await recordBoth(owner.id);
    const deleted = await recordBoth(owner.id);
    await ctx.dispatcher.invoke(
      DELETE_RECORDING,
      { id: deleted, expectedVersion: 1 },
      ctx.as.user(owner.id),
    );

    const notMine = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, note: "Not mine", expectedVersion: 1 },
      ctx.as.user(other.id),
    );
    const gone = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id: deleted, note: "Too late", expectedVersion: 2 },
      ctx.as.user(owner.id),
    );

    expect([notMine, gone]).toMatchObject([
      { error: { code: "not_found" } },
      { error: { code: "not_found" } },
    ]);
    expect(await readingsOf(owner.id, "weight")).toMatchObject([{ note: "Fasted" }]);
  });

  test.each([
    [
      "a time more than 5 minutes in the future",
      { takenAt: "2026-03-01T09:35:00.001Z" },
      "takenAt",
      "in_future",
    ],
    ["a note over 500 characters", { note: "a".repeat(501) }, "note", "too_long"],
  ])("rejects %s as a rule_violation on that field", async (_, change, field, rule) => {
    const user = await ctx.createUser();
    const id = await recordBoth(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, ...change, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation(field, rule));
  });

  test("denies an agent principal, keeping the recording", async () => {
    const user = await ctx.createUser();
    const id = await recordBoth(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, note: "Agent", expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await readingsOf(user.id, "weight")).toMatchObject([{ note: "Fasted" }]);
  });

  test("keeps the corrected recording's earlier version as history", async () => {
    const user = await ctx.createUser();
    const id = await recordBoth(user.id);

    await ctx.dispatcher.invoke(
      EDIT_RECORDING,
      { id, note: "Corrected", expectedVersion: 1 },
      { ...ctx.as.user(user.id), correlationId: "correct-1" },
    );

    // History has no read capability in v1: the table is the pattern's only observable outcome.
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_id, correlation_id, snapshot ->> 'note' AS note
      FROM mod_biometrics.recording_history WHERE entity_id = ${id} ORDER BY history_id
    `);
    expect(rows).toEqual([
      expect.objectContaining({ op: "insert", note: "Fasted" }),
      { op: "update", principal_id: user.id, correlation_id: "correct-1", note: "Corrected" },
    ]);
  });
});
