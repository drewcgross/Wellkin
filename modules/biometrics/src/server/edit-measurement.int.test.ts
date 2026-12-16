import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const CREATE = "modules.biometrics.createMeasurement";
const EDIT = "modules.biometrics.editMeasurement";
const RECORD = "modules.biometrics.recordReadings";
const LIST_READINGS = "modules.biometrics.listReadings";

async function createMeasurement(userId: string, dimension = "count") {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    CREATE,
    { id, name: "Glasses of water", description: "Daily water intake.", dimension },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`createMeasurement failed: ${result.error.code}`);
  return id;
}

async function readingsOf(userId: string, measurement: string) {
  const result = await ctx.dispatcher.invoke(LIST_READINGS, { measurement }, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return z.object({ items: z.array(z.unknown()) }).parse(result.value).items;
}

describe("modules.biometrics.editMeasurement", () => {
  test("renames and redescribes a custom measurement in place, keeping its readings and definition", async () => {
    const user = await ctx.createUser();
    const id = await createMeasurement(user.id);
    await ctx.dispatcher.invoke(
      RECORD,
      {
        id: ctx.ids.next(),
        takenAt: "2026-03-01T07:15:00.000Z",
        readings: [{ id: ctx.ids.next(), measurement: id, value: { value: 6, unit: "count" } }],
      },
      ctx.as.user(user.id),
    );
    const before = await readingsOf(user.id, id);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, name: " Water ", description: " Glasses a day. ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id,
        origin: "custom",
        name: "Water",
        description: "Glasses a day.",
        version: 2,
        hasReadings: true,
        dimension: "count",
      },
    });
    expect(await readingsOf(user.id, id)).toEqual(before);
  });

  test("leaves a field it is not given as it was", async () => {
    const user = await ctx.createUser();
    const id = await createMeasurement(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, description: "", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { name: "Glasses of water", description: "", version: 2 },
    });
  });

  test("records each change in the measurement's history", async () => {
    const user = await ctx.createUser();
    const id = await createMeasurement(user.id);

    await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Water", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    // History has no read capability in v1: the history table is its only observable outcome.
    const history = await ctx.db.execute(sql`
      SELECT op, snapshot ->> 'name' AS name FROM mod_biometrics.measurement_history
      WHERE entity_id = ${id} ORDER BY history_id
    `);
    expect(history.rows).toEqual([
      { op: "insert", name: "Glasses of water" },
      { op: "update", name: "Water" },
    ]);
  });

  test("returns conflict for a stale expectedVersion, keeping the newer text", async () => {
    const user = await ctx.createUser();
    const id = await createMeasurement(user.id);
    await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Newer", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const stale = await ctx.dispatcher.invoke(
      EDIT,
      { id, name: "Older", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(stale).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
  });

  test("returns not_found for another user's measurement, a standard one, or none", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await createMeasurement(owner.id);

    const attempts = await Promise.all(
      [id, "weight", ctx.ids.next()].map((target) =>
        ctx.dispatcher.invoke(
          EDIT,
          { id: target, name: "Mine now", expectedVersion: 1 },
          ctx.as.user(other.id),
        ),
      ),
    );

    for (const attempt of attempts) {
      expect(attempt).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });

  test.each([
    ["a blank name", { name: "" }, "name", "required"],
    [
      "a description over 500 characters",
      { description: "x".repeat(501) },
      "description",
      "too_long",
    ],
  ])("rejects %s as rule_violation", async (_, overrides, field, rule) => {
    const user = await ctx.createUser();
    const id = await createMeasurement(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, expectedVersion: 1, ...overrides },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
    });
  });

  test("rejects a change of dimension as invalid_input: it is a different measurement", async () => {
    const user = await ctx.createUser();
    const id = await createMeasurement(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id, dimension: "mass", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });
});
