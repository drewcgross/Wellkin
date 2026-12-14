import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { createDispatcher, createRegistry, moduleCapabilities } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import { biometricsServer, createBiometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const LOG_READING = "modules.biometrics.logReading";
const GET_READING = "modules.biometrics.getReading";
const EDIT_READING = "modules.biometrics.editReading";
const DELETE_READING = "modules.biometrics.deleteReading";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";

async function logWeight(userId: string, value = 82.4) {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    LOG_READING,
    { id, measure: "weight", value: { value, unit: "kg" }, takenAt: TAKEN_AT, note: "Fasted" },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`logReading failed: ${result.error.code}`);
  return id;
}

async function readingOf(userId: string, id: string) {
  const result = await ctx.dispatcher.invoke(GET_READING, { id }, ctx.as.user(userId));
  if (!result.ok) throw new Error(`getReading failed: ${result.error.code}`);
  return result.value;
}

function ruleViolation(field: string, rule: string) {
  return {
    ok: false,
    error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
  };
}

describe("modules.biometrics.editReading", () => {
  test("changes the value, time and note, returning the reading's next version", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      {
        id,
        value: { value: 180, unit: "lb" },
        takenAt: "2026-02-28T20:00:00.000Z",
        note: "  Evening ",
        expectedVersion: 1,
      },
      ctx.as.user(user.id),
    );

    const edited = {
      id,
      measure: "weight",
      value: { value: 81.6466266, unit: "kg" },
      takenAt: "2026-02-28T20:00:00.000Z",
      note: "Evening",
      version: 2,
      createdAt: "2026-03-01T09:30:00.000Z",
      updatedAt: "2026-03-01T09:30:00.000Z",
    };
    expect(result).toEqual({ ok: true, value: edited });
    expect(await readingOf(user.id, id)).toEqual(edited);
  });

  test("leaves fields it is not given as they were, and clears the note with null", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await logWeight(user.id);

    await ctx.dispatcher.invoke(EDIT_READING, { id, note: null, expectedVersion: 1 }, as);

    expect(await readingOf(user.id, id)).toMatchObject({
      value: { value: 82.4, unit: "kg" },
      takenAt: TAKEN_AT,
      note: null,
      version: 2,
    });
  });

  test("returns conflict for a stale expectedVersion, keeping the newer data", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await logWeight(user.id);
    await ctx.dispatcher.invoke(EDIT_READING, { id, note: "Newer", expectedVersion: 1 }, as);

    const stale = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, note: "Older", expectedVersion: 1 },
      as,
    );

    expect(stale).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await readingOf(user.id, id)).toMatchObject({ note: "Newer", version: 2 });
  });

  test("returns not_found for a deleted reading", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const id = await logWeight(user.id);
    await ctx.dispatcher.invoke(DELETE_READING, { id, expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, note: "Too late", expectedVersion: 2 },
      as,
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("returns not_found for another user's reading, keeping it", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const id = await logWeight(owner.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, note: "Not mine", expectedVersion: 1 },
      ctx.as.user(other.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await readingOf(owner.id, id)).toMatchObject({ note: "Fasted", version: 1 });
  });

  test("rejects a changed value outside the limits as a rule_violation on value", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 882, unit: "lb" }, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("value", "outside_limits"));
    expect(await readingOf(user.id, id)).toMatchObject({ value: { value: 82.4 }, version: 1 });
  });

  test("rejects a time more than 5 minutes in the future as a rule_violation on takenAt", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, takenAt: "2026-03-01T09:35:00.001Z", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("takenAt", "in_future"));
  });

  test("rejects a note over 500 characters as a rule_violation on note", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, note: "a".repeat(501), expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("note", "too_long"));
  });

  test.each([
    ["a missing expectedVersion", { note: "x", expectedVersion: undefined }, ["expectedVersion"]],
    ["a unit of another dimension", { value: { value: 80, unit: "cm" } }, ["value", "unit"]],
    ["a time that is not an ISO UTC instant", { takenAt: "1 March 2026" }, ["takenAt"]],
    ["a change of measure", { measure: "waist" }, []],
  ])("rejects %s as invalid_input", async (_, overrides, path) => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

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
    const id = await logWeight(user.id);

    const result = await ctx.dispatcher.invoke(
      EDIT_READING,
      { id, note: "Agent", expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await readingOf(user.id, id)).toMatchObject({ note: "Fasted", version: 1 });
  });

  test("over HTTP, answers 200 when edited, 409 when stale and 422 for a broken rule", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);
    const post = (body: Record<string, unknown>) =>
      ctx.app.request("/api/capabilities/modules/biometrics/editReading", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify({ id, ...body }),
      });

    const edited = await post({ note: "Edited", expectedVersion: 1 });
    const stale = await post({ note: "Stale", expectedVersion: 1 });
    const broken = await post({ value: { value: 5, unit: "kg" }, expectedVersion: 2 });

    expect([edited.status, stale.status, broken.status]).toEqual([200, 409, 422]);
  });
});

// History has no read capability in v1, so this reads the history table directly: it is the
// pattern's only observable outcome.
describe("reading history of an edit", () => {
  test("records the edited snapshot as an update, by the principal", async () => {
    const user = await ctx.createUser();
    const id = await logWeight(user.id);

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
  logger: { info: () => undefined, error: () => undefined },
});

describe("modules.biometrics.editReading of a reading now outside the limits", () => {
  test("allows editing its note and time, re-checking limits only when the value changes", async () => {
    const user = await narrowed.createUser();
    const as = narrowed.as.user(user.id);
    const id = narrowed.ids.next();
    const logged = await beforeNarrowing.invoke(
      LOG_READING,
      { id, measure: "weight", value: { value: 120, unit: "kg" }, takenAt: TAKEN_AT },
      as,
    );

    const noteAndTime = await narrowed.dispatcher.invoke(
      EDIT_READING,
      { id, note: "Old scale", takenAt: "2026-02-01T08:00:00.000Z", expectedVersion: 1 },
      as,
    );
    const sameValue = await narrowed.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 120, unit: "kg" }, expectedVersion: 2 },
      as,
    );
    const otherValue = await narrowed.dispatcher.invoke(
      EDIT_READING,
      { id, value: { value: 119, unit: "kg" }, expectedVersion: 3 },
      as,
    );

    expect(logged.ok).toBe(true);
    expect(noteAndTime).toMatchObject({ ok: true, value: { note: "Old scale", version: 2 } });
    expect(sameValue).toMatchObject({ ok: true, value: { value: { value: 120 }, version: 3 } });
    expect(otherValue).toMatchObject(ruleViolation("value", "outside_limits"));
  });
});
