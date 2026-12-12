import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const LOG_READING = "modules.biometrics.logReading";
const LIST_READINGS = "modules.biometrics.listReadings";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";

function weightReading(overrides: Record<string, unknown> = {}) {
  return {
    id: ctx.ids.next(),
    measure: "weight",
    value: { value: 82.4, unit: "kg" },
    takenAt: TAKEN_AT,
    ...overrides,
  };
}

async function readingsOf(userId: string, measure = "weight") {
  const result = await ctx.dispatcher.invoke(LIST_READINGS, { measure }, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return z.object({ items: z.array(z.unknown()) }).parse(result.value).items;
}

function ruleViolation(field: string, rule: string) {
  return {
    ok: false,
    error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
  };
}

describe("modules.biometrics.logReading", () => {
  test("stores a reading and returns it, created", async () => {
    const user = await ctx.createUser();
    const input = weightReading({ note: "After the run" });

    const result = await ctx.dispatcher.invoke(LOG_READING, input, ctx.as.user(user.id));

    const reading = {
      id: input.id,
      measure: "weight",
      value: { value: 82.4, unit: "kg" },
      takenAt: TAKEN_AT,
      note: "After the run",
      version: 1,
      createdAt: "2026-03-01T09:30:00.000Z",
      updatedAt: "2026-03-01T09:30:00.000Z",
    };
    expect(result).toEqual({ ok: true, value: reading, meta: { outcome: "created" } });
    expect(await readingsOf(user.id)).toEqual([reading]);
  });

  test("converts a value in any unit of the measure's dimension to the canonical unit, unrounded", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ value: { value: 180, unit: "lb" } }),
      ctx.as.user(user.id),
    );

    // 180 × 0.45359237 kg, exactly as floating point gives it: never quantised to 81.6.
    expect(result).toMatchObject({ ok: true, value: { value: { value: 81.6466266, unit: "kg" } } });
  });

  test("replays a retried create with the same id and input, storing it once", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = weightReading({ note: "  Same  " });
    const first = await ctx.dispatcher.invoke(LOG_READING, input, as);

    const retried = await ctx.dispatcher.invoke(LOG_READING, input, as);

    expect(first.ok && retried.ok && retried.value).toEqual(first.ok && first.value);
    expect(retried).toMatchObject({ meta: { outcome: "replayed" } });
    expect(await readingsOf(user.id)).toHaveLength(1);
  });

  test("returns conflict for the same id with different input, and keeps the first", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = weightReading();
    await ctx.dispatcher.invoke(LOG_READING, input, as);

    const result = await ctx.dispatcher.invoke(
      LOG_READING,
      { ...input, value: { value: 83, unit: "kg" } },
      as,
    );

    expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await readingsOf(user.id)).toMatchObject([{ value: { value: 82.4 } }]);
  });

  test("returns conflict for an id another user's reading already has", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const input = weightReading();
    await ctx.dispatcher.invoke(LOG_READING, input, ctx.as.user(owner.id));

    const result = await ctx.dispatcher.invoke(LOG_READING, input, ctx.as.user(other.id));

    expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await readingsOf(other.id)).toEqual([]);
  });

  test.each([
    ["below the minimum", { value: 19.9, unit: "kg" }],
    ["above the maximum", { value: 400.1, unit: "kg" }],
    ["above the maximum once converted", { value: 882, unit: "lb" }],
  ])("rejects a value %s as a rule_violation on value, storing nothing", async (_, value) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ value }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(ruleViolation("value", "outside_limits"));
    expect(await readingsOf(user.id)).toEqual([]);
  });

  test("accepts values on the limits", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const min = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ value: { value: 20, unit: "kg" } }),
      as,
    );
    const max = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ value: { value: 400, unit: "kg" } }),
      as,
    );

    expect([min.ok, max.ok]).toEqual([true, true]);
  });

  test("rejects a reading more than 5 minutes in the future, but not one 5 minutes ahead", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const tooLate = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ takenAt: "2026-03-01T09:35:00.001Z" }),
      as,
    );
    const justInTime = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ takenAt: "2026-03-01T09:35:00.000Z" }),
      as,
    );

    expect(tooLate).toMatchObject(ruleViolation("takenAt", "in_future"));
    expect(justInTime.ok).toBe(true);
  });

  test("trims the note and stores an empty one as null", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const trimmed = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ note: "  Fasted \n" }),
      as,
    );
    const blank = await ctx.dispatcher.invoke(LOG_READING, weightReading({ note: "   " }), as);

    expect(trimmed).toMatchObject({ value: { note: "Fasted" } });
    expect(blank).toMatchObject({ value: { note: null } });
  });

  test("allows a 500-character note after trimming and rejects a longer one", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const longest = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ note: ` ${"a".repeat(500)} ` }),
      as,
    );
    const tooLong = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ note: "a".repeat(501) }),
      as,
    );

    expect(longest.ok).toBe(true);
    expect(tooLong).toMatchObject(ruleViolation("note", "too_long"));
  });

  test("reports every broken rule at once", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ value: { value: 1, unit: "kg" }, takenAt: "2026-03-02T00:00:00.000Z" }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      error: {
        code: "rule_violation",
        details: {
          violations: [
            { field: "value", rule: "outside_limits" },
            { field: "takenAt", rule: "in_future" },
          ],
        },
      },
    });
  });

  test.each([
    ["a unit of another dimension", { value: { value: 80, unit: "cm" } }, ["value", "unit"]],
    ["an unknown measure", { measure: "height" }, ["measure"]],
    ["an id that is not a UUIDv7", { id: "019ca8bb-b5c0-4000-8000-000000000001" }, ["id"]],
    ["a time that is not an ISO UTC instant", { takenAt: "1 March 2026" }, ["takenAt"]],
    ["a value that is not a number", { value: { value: "82", unit: "kg" } }, ["value", "value"]],
  ])("rejects %s as invalid_input on that field", async (_, overrides, path) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading(overrides),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
  });

  test("rejects a user id in the input as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LOG_READING,
      weightReading({ userId: user.id }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("denies an agent principal, even on a user's own data, storing nothing", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LOG_READING, weightReading(), ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await readingsOf(user.id)).toEqual([]);
  });

  test("forbids a user logging a reading for another user", async () => {
    const actor = await ctx.createUser();
    const owner = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LOG_READING, weightReading(), {
      principal: { kind: "user", id: actor.id },
      subject: { kind: "user", userId: owner.id },
    });

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("over HTTP, answers 201 when created and 200 when replayed", async () => {
    const user = await ctx.createUser();
    const post = (body: unknown) =>
      ctx.app.request("/api/capabilities/modules/biometrics/logReading", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify(body),
      });
    const input = weightReading();

    const created = await post(input);
    const replayed = await post(input);
    const outside = await post(weightReading({ value: { value: 5, unit: "kg" } }));

    expect([created.status, replayed.status, outside.status]).toEqual([201, 200, 422]);
  });
});

// Drizzle wraps the driver's error; the trigger's message is on its cause.
const appendOnly = { cause: { message: expect.stringContaining("is append-only") } };
const noPrincipal = { cause: { message: expect.stringContaining("has no principal") } };

// History has no read capability in v1, so these read the history table directly: it is the
// pattern's only observable outcome.
describe("reading history", () => {
  test("records the created reading's snapshot, op, time, principal and tracing ids", async () => {
    const user = await ctx.createUser();
    const input = weightReading();

    await ctx.dispatcher.invoke(LOG_READING, input, {
      ...ctx.as.user(user.id),
      correlationId: "quick-log-1",
    });

    const { rows } = await ctx.db.execute(sql`
      SELECT op, changed_at, principal_kind, principal_id, invocation_id, correlation_id,
             snapshot ->> 'value' AS value, snapshot ->> 'user_id' AS user_id
      FROM mod_biometrics.reading_history WHERE entity_id = ${input.id}
    `);
    expect(rows).toEqual([
      {
        op: "insert",
        changed_at: "2026-03-01 09:30:00+00",
        principal_kind: "user",
        principal_id: user.id,
        invocation_id: expect.any(String),
        correlation_id: "quick-log-1",
        value: "82.4",
        user_id: user.id,
      },
    ]);
    const invoked = ctx.logs.findLast((line) => line.fields.correlationId === "quick-log-1");
    expect(rows[0]?.invocation_id).toBe(invoked?.fields.invocationId);
  });

  test("is append-only", async () => {
    const user = await ctx.createUser();
    const input = weightReading();
    await ctx.dispatcher.invoke(LOG_READING, input, ctx.as.user(user.id));

    await expect(
      ctx.db.execute(sql`DELETE FROM mod_biometrics.reading_history WHERE entity_id = ${input.id}`),
    ).rejects.toMatchObject(appendOnly);
    await expect(
      ctx.db.execute(
        sql`UPDATE mod_biometrics.reading_history SET op = 'update' WHERE entity_id = ${input.id}`,
      ),
    ).rejects.toMatchObject(appendOnly);
  });

  test("refuses a change made outside a capability, which has no principal", async () => {
    const user = await ctx.createUser();
    const input = weightReading();
    await ctx.dispatcher.invoke(LOG_READING, input, ctx.as.user(user.id));

    await expect(
      ctx.db.execute(sql`UPDATE mod_biometrics.reading SET note = 'sneaky' WHERE id = ${input.id}`),
    ).rejects.toMatchObject(noPrincipal);
  });
});
