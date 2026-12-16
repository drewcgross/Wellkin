import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";

function recordingInput() {
  return {
    id: ctx.ids.next(),
    takenAt: "2026-03-01T07:15:00.000Z",
    note: "Fasted",
    readings: [{ id: ctx.ids.next(), measurement: "weight", value: { value: 82.4, unit: "kg" } }],
  };
}

// Drizzle wraps the driver's error; the trigger's message is on its cause.
const appendOnly = { cause: { message: expect.stringContaining("is append-only") } };
const noPrincipal = { cause: { message: expect.stringContaining("has no principal") } };

// History has no read capability in v1, so these read the history tables directly: it is the
// pattern's only observable outcome.
describe("recording and reading history", () => {
  test("records each created row's snapshot, op, time, principal and tracing ids", async () => {
    const user = await ctx.createUser();
    const input = recordingInput();

    await ctx.dispatcher.invoke(RECORD, input, {
      ...ctx.as.user(user.id),
      correlationId: "record-1",
    });

    const historyOf = (table: string, id: string, field: string) =>
      ctx.db.execute(sql`
        SELECT op, changed_at, principal_kind, principal_id, invocation_id, correlation_id,
               snapshot ->> ${field} AS field
        FROM ${sql.raw(`mod_biometrics.${table}_history`)} WHERE entity_id = ${id}
      `);
    const traced = (field: string) => ({
      op: "insert",
      changed_at: "2026-03-01 09:30:00+00",
      principal_kind: "user",
      principal_id: user.id,
      invocation_id: expect.any(String),
      correlation_id: "record-1",
      field,
    });
    const recording = await historyOf("recording", input.id, "note");
    const reading = await historyOf("reading", input.readings[0]!.id, "value");
    expect(recording.rows).toEqual([traced("Fasted")]);
    expect(reading.rows).toEqual([traced("82.4")]);
    const invoked = ctx.logs.findLast((line) => line.fields.correlationId === "record-1");
    expect(recording.rows[0]?.invocation_id).toBe(invoked?.fields.invocationId);
  });

  test("is append-only", async () => {
    const user = await ctx.createUser();
    const input = recordingInput();
    await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(user.id));

    await expect(
      ctx.db.execute(
        sql`DELETE FROM mod_biometrics.recording_history WHERE entity_id = ${input.id}`,
      ),
    ).rejects.toMatchObject(appendOnly);
    await expect(
      ctx.db.execute(
        sql`UPDATE mod_biometrics.reading_history SET op = 'update' WHERE entity_id = ${input.readings[0]!.id}`,
      ),
    ).rejects.toMatchObject(appendOnly);
  });

  test("refuses a change made outside a capability, which has no principal", async () => {
    const user = await ctx.createUser();
    const input = recordingInput();
    await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(user.id));

    await expect(
      ctx.db.execute(
        sql`UPDATE mod_biometrics.recording SET note = 'sneaky' WHERE id = ${input.id}`,
      ),
    ).rejects.toMatchObject(noPrincipal);
    await expect(
      ctx.db.execute(sql`UPDATE mod_biometrics.measurement_definition SET current = false`),
    ).rejects.toMatchObject(noPrincipal);
  });
});
