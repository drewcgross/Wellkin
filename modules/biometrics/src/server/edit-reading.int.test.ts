import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { createDispatcher, createRegistry, moduleCapabilities } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer, createBiometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const GET_READING = "modules.biometrics.getReading";
const EDIT_READING = "modules.biometrics.editReading";
const DELETE_READING = "modules.biometrics.deleteReading";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";

/** Records one weight of `value` kg in its own recording; resolves to the reading's id. */
function recordWeight(userId: string, value = 82.4, dispatcher = ctx.dispatcher, ids = ctx.ids) {
  const id = ids.next();
  return dispatcher
    .invoke(
      RECORD,
      {
        id: ids.next(),
        takenAt: TAKEN_AT,
        note: "Fasted",
        readings: [{ id, measurement: "weight", value: { value, unit: "kg" } }],
      },
      { principal: { kind: "user", id: userId }, subject: { kind: "user", userId } },
    )
    .then((result) => {
      if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
      return id;
    });
}

async function readingOf(userId: string, id: string) {
  const result = await ctx.dispatcher.invoke(GET_READING, { id }, ctx.as.user(userId));
  if (!result.ok) throw new Error(`getReading failed: ${result.error.code}`);
  return result.value;
}

const kg = (value: number) => ({ value, unit: "kg" });

function ruleViolation(field: string, rule: string) {
  return {
    ok: false,
    error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
  };
}

describe("modules.biometrics.editReading", () => {
  test("corrects the value, returning the reading's next version with its recording's time and note", async () => {
    const user = await ctx.createUser();
    const id = await recordWeight(user.id);
    const before = z.looseObject({}).parse(await readingOf(user.id, id));

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 180, unit: "lb" }, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const edited = {
      ...before,
      value: { value: 81.6466266, unit: "kg" },
      takenAt: TAKEN_AT,
      note: "Fasted",
      version: 2,
    };
    expect(result).toEqual({ ok: true, value: edited });
    expect(await readingOf(user.id, id)).toEqual(edited);
  });

  test("returns conflict for a stale expectedVersion, keeping the newer data", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await recordWeight(user.id);
    await ctx.dispatcher.invoke(EDIT_READING, { id, value: kg(83), expectedVersion: 1 }, as);

    const stale = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: kg(81), expectedVersion: 1 },
      as,
    );

    expect(stale).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await readingOf(user.id, id)).toMatchObject({ value: kg(83), version: 2 });
  });

  test("returns not_found for a deleted reading", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await recordWeight(user.id);
    await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: kg(83), expectedVersion: 2 },
      as,
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("returns not_found for another user's reading, keeping it", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await recordWeight(owner.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: kg(83), expectedVersion: 1 },
      ctx.as.user(other.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await readingOf(owner.id, id)).toMatchObject({ value: kg(82.4), version: 1 });
  });

  test("rejects a changed value outside the limits as a rule_violation on value", async () => {
    const user = await ctx.createUser();
    const id = await recordWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 882, unit: "lb" }, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("value", "outside_limits"));
    expect(await readingOf(user.id, id)).toMatchObject({ value: { value: 82.4 }, version: 1 });
  });

  test.each([
    [
      "a missing expectedVersion",
      { value: kg(83), expectedVersion: undefined },
      ["expectedVersion"],
    ],
    ["a missing value", {}, ["value"]],
    ["a unit of another dimension", { value: { value: 80, unit: "cm" } }, ["value", "unit"]],
    ["a time, which is its recording's", { value: kg(83), takenAt: TAKEN_AT }, []],
    ["a note, which is its recording's", { value: kg(83), note: "x" }, []],
    ["a change of measurement", { value: kg(83), measurement: "waist" }, []],
  ])("rejects %s as invalid_input", async (_, overrides, path) => {
    const user = await ctx.createUser();
    const id = await recordWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, expectedVersion: 1, ...overrides },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
  });

  test("denies an agent principal, even on a user's own data, keeping the reading", async () => {
    const user = await ctx.createUser();
    const id = await recordWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: kg(83), expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await readingOf(user.id, id)).toMatchObject({ value: kg(82.4), version: 1 });
  });

  test("over HTTP, answers 200 when edited, 409 when stale and 422 for a broken rule", async () => {
    const user = await ctx.createUser();
    const id = await recordWeight(user.id);
    const post = (body: Record<string, unknown>) =>
      ctx.app.request("/api/capabilities/modules/biometrics/editReading", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify({ id, ...body }),
      });

    const edited = await post({ value: kg(83), expectedVersion: 1 });
    const stale = await post({ value: kg(84), expectedVersion: 1 });
    const broken = await post({ value: { value: 5, unit: "kg" }, expectedVersion: 2 });

    expect([edited.status, stale.status, broken.status]).toEqual([200, 409, 422]);
  });
});

// History has no read capability in v1, so this reads the history table directly: it is the
// pattern's only observable outcome.
describe("reading history of an edit", () => {
  test("records the edited snapshot as an update, by the principal", async () => {
    const user = await ctx.createUser();
    const id = await recordWeight(user.id);

    await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 81, unit: "kg" }, expectedVersion: 1 },
      { ...ctx.as.user(user.id), correlationId: "inline-edit-1" },
    );

    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_id, correlation_id, snapshot ->> 'value' AS value,
             snapshot ->> 'version' AS version
      FROM mod_biometrics.reading_history WHERE entity_id = ${id} ORDER BY history_id
    `);
    expect(rows).toEqual([
      expect.objectContaining({ op: "insert", value: "82.4", version: "1" }),
      {
        op: "update",
        principal_id: user.id,
        correlation_id: "inline-edit-1",
        value: "81",
        version: "2",
      },
    ]);
  });
});

// The deployment narrows weight's limits after a reading was logged under the defaults: the same
// database, first served with the default limits, then with the narrowed ones.
const narrowed = await createTestContext({
  modules: [createBiometricsServer({ limits: { weight: { min: 20, max: 100 } } })],
});
const beforeNarrowing = createDispatcher({
  db: narrowed.db,
  registry: createRegistry(moduleCapabilities([biometricsServer])),
  clock: narrowed.clock,
  ids: narrowed.ids,
  logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
});

describe("modules.biometrics.editReading of a reading now outside the limits", () => {
  test("allows re-entering its value, re-checking limits only when the value changes", async () => {
    const user = await narrowed.createUser();
    const as = narrowed.as.user(user.id);
    const id = await recordWeight(user.id, 120, beforeNarrowing, narrowed.ids);

    const sameValue = await narrowed.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 120, unit: "kg" }, expectedVersion: 1 },
      as,
    );
    const otherValue = await narrowed.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 119, unit: "kg" }, expectedVersion: 2 },
      as,
    );

    expect(sameValue).toMatchObject({ ok: true, value: { value: { value: 120 }, version: 2 } });
    expect(otherValue).toMatchObject(ruleViolation("value", "outside_limits"));
  });
});
