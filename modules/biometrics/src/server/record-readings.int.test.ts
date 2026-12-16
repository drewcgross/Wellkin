import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const RECORD = "modules.biometrics.recordReadings";
const LIST_READINGS = "modules.biometrics.listReadings";
const TAKEN_AT = "2026-03-01T07:15:00.000Z";
const NOW = "2026-03-01T09:30:00.000Z";

const weight = (overrides: Record<string, unknown> = {}) => ({
  id: ctx.ids.next(),
  measurement: "weight",
  value: { value: 82.4, unit: "kg" },
  ...overrides,
});

function recordingInput(overrides: Record<string, unknown> = {}) {
  return { id: ctx.ids.next(), takenAt: TAKEN_AT, readings: [weight()], ...overrides };
}

async function readingsOf(userId: string, measurement = "weight") {
  const result = await ctx.dispatcher.invoke(LIST_READINGS, { measurement }, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return z.object({ items: z.array(z.unknown()) }).parse(result.value).items;
}

function ruleViolations(...violations: [string, string][]) {
  return {
    ok: false,
    error: {
      code: "rule_violation",
      details: { violations: violations.map(([field, rule]) => ({ field, rule })) },
    },
  };
}

describe("modules.biometrics.recordReadings", () => {
  test("stores a recording of several readings and returns it, created", async () => {
    const user = await ctx.createUser();
    const [w, f] = [
      weight(),
      weight({ measurement: "body-fat", value: { value: 21.5, unit: "percent" } }),
    ];
    const input = recordingInput({ note: "After the run", readings: [w, f] });

    const result = await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(user.id));

    const inRecording = { id: input.id, version: 1 };
    const shared = {
      definition: expect.any(String),
      recording: inRecording,
      takenAt: TAKEN_AT,
      note: "After the run",
      version: 1,
      createdAt: NOW,
      updatedAt: NOW,
    };
    const weightReading = {
      id: w.id,
      measurement: "weight",
      value: { value: 82.4, unit: "kg" },
      ...shared,
    };
    const fatReading = {
      id: f.id,
      measurement: "body-fat",
      value: { value: 21.5, unit: "percent" },
      ...shared,
    };
    expect(result).toEqual({
      ok: true,
      value: {
        id: input.id,
        takenAt: TAKEN_AT,
        note: "After the run",
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
        readings: [weightReading, fatReading],
      },
      meta: { outcome: "created" },
    });
    expect(await readingsOf(user.id)).toEqual([weightReading]);
    expect(await readingsOf(user.id, "body-fat")).toEqual([fatReading]);
  });

  test("records only the measurements sent: no reading for a measurement left out", async () => {
    const user = await ctx.createUser();

    await ctx.dispatcher.invoke(RECORD, recordingInput(), ctx.as.user(user.id));

    expect(await readingsOf(user.id, "waist")).toEqual([]);
  });

  test("converts a value in any unit of the measurement's dimension to the canonical unit, unrounded", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ readings: [weight({ value: { value: 180, unit: "lb" } })] }),
      ctx.as.user(user.id),
    );

    // 180 × 0.45359237 kg, exactly as floating point gives it: never quantised to 81.6.
    expect(result).toMatchObject({
      ok: true,
      value: { readings: [{ value: { value: 81.6466266 } }] },
    });
  });

  test("replays a retried create with the same id and input, storing it once", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = recordingInput({ note: "  Same  " });
    const first = await ctx.dispatcher.invoke(RECORD, input, as);

    const retried = await ctx.dispatcher.invoke(RECORD, input, as);

    expect(first.ok && retried.ok && retried.value).toEqual(first.ok && first.value);
    expect(retried).toMatchObject({ meta: { outcome: "replayed" } });
    expect(await readingsOf(user.id)).toHaveLength(1);
  });

  test("concurrent recordings sharing a reading id: one is created, the other conflicts", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const readings = [weight()];

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        ctx.dispatcher.invoke(RECORD, recordingInput({ readings }), as),
      ),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toEqual(
      Array.from({ length: 7 }, () =>
        expect.objectContaining({ error: expect.objectContaining({ code: "conflict" }) }),
      ),
    );
    expect(await readingsOf(user.id)).toHaveLength(1);
  });

  test.each([
    [
      "a different value",
      (input: ReturnType<typeof recordingInput>) => ({
        ...input,
        readings: [{ ...input.readings[0], value: { value: 83, unit: "kg" } }],
      }),
    ],
    [
      "a different time",
      (input: ReturnType<typeof recordingInput>) => ({
        ...input,
        takenAt: "2026-03-01T07:00:00.000Z",
      }),
    ],
    [
      "a different note",
      (input: ReturnType<typeof recordingInput>) => ({ ...input, note: "Other" }),
    ],
    [
      "an extra reading",
      (input: ReturnType<typeof recordingInput>) => ({
        ...input,
        readings: [
          ...input.readings,
          weight({ measurement: "waist", value: { value: 90, unit: "cm" } }),
        ],
      }),
    ],
  ])("returns conflict for the same id with %s, and keeps the first", async (_, change) => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const input = recordingInput();
    await ctx.dispatcher.invoke(RECORD, input, as);

    const result = await ctx.dispatcher.invoke(RECORD, change(input), as);

    expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await readingsOf(user.id)).toMatchObject([
      { value: { value: 82.4 }, takenAt: TAKEN_AT },
    ]);
    expect(await readingsOf(user.id, "waist")).toEqual([]);
  });

  test("returns not_found for an id another user's recording already has", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    const input = recordingInput();
    await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(owner.id));

    const result = await ctx.dispatcher.invoke(RECORD, input, ctx.as.user(other.id));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await readingsOf(other.id)).toEqual([]);
  });

  test("returns conflict for a reading id another recording already has, storing nothing", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const first = recordingInput();
    await ctx.dispatcher.invoke(RECORD, first, as);

    const result = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ readings: first.readings }),
      as,
    );

    expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await readingsOf(user.id)).toHaveLength(1);
  });

  test.each([
    ["below the minimum", { value: 19.9, unit: "kg" }],
    ["above the maximum", { value: 400.1, unit: "kg" }],
    ["above the maximum once converted", { value: 882, unit: "lb" }],
  ])(
    "rejects a value %s as a rule_violation on that reading, storing nothing",
    async (_, value) => {
      const user = await ctx.createUser();
      const readings = [
        weight({ measurement: "waist", value: { value: 90, unit: "cm" } }),
        weight({ value }),
      ];

      const result = await ctx.dispatcher.invoke(
        RECORD,
        recordingInput({ readings }),
        ctx.as.user(user.id),
      );

      expect(result).toMatchObject(ruleViolations(["readings.1.value", "outside_limits"]));
      expect(await readingsOf(user.id, "waist")).toEqual([]);
    },
  );

  test("accepts values on the limits", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const min = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ readings: [weight({ value: { value: 20, unit: "kg" } })] }),
      as,
    );
    const max = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ readings: [weight({ value: { value: 400, unit: "kg" } })] }),
      as,
    );

    expect([min.ok, max.ok]).toEqual([true, true]);
  });

  test("rejects a time more than 5 minutes in the future, but not one 5 minutes ahead", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const tooLate = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ takenAt: "2026-03-01T09:35:00.001Z" }),
      as,
    );
    const justInTime = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ takenAt: "2026-03-01T09:35:00.000Z" }),
      as,
    );

    expect(tooLate).toMatchObject(ruleViolations(["takenAt", "in_future"]));
    expect(justInTime.ok).toBe(true);
  });

  test("trims the note, stores an empty one as null, and rejects one over 500 characters", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    const trimmed = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ note: ` ${"a".repeat(500)} ` }),
      as,
    );
    const blank = await ctx.dispatcher.invoke(RECORD, recordingInput({ note: "   " }), as);
    const tooLong = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({ note: "a".repeat(501) }),
      as,
    );

    expect(trimmed).toMatchObject({ value: { note: "a".repeat(500) } });
    expect(blank).toMatchObject({ value: { note: null } });
    expect(tooLong).toMatchObject(ruleViolations(["note", "too_long"]));
  });

  test("reports every broken rule at once", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput({
        takenAt: "2026-03-02T00:00:00.000Z",
        readings: [weight({ value: { value: 1, unit: "kg" } })],
      }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject(
      ruleViolations(["takenAt", "in_future"], ["readings.0.value", "outside_limits"]),
    );
  });

  test.each([
    [
      "a unit of another dimension",
      { readings: [weight({ value: { value: 80, unit: "cm" } })] },
      ["readings", 0, "value", "unit"],
    ],
    [
      "an unknown measurement",
      { readings: [weight({ measurement: "shoe-size" })] },
      ["readings", 0, "measurement"],
    ],
    ["no readings", { readings: [] }, ["readings"]],
    ["a measurement twice", { readings: [weight(), weight()] }, ["readings", 1, "measurement"]],
    ["an id that is not a UUIDv7", { id: "019ca8bb-b5c0-4000-8000-000000000001" }, ["id"]],
    ["a time that is not an ISO UTC instant", { takenAt: "1 March 2026" }, ["takenAt"]],
    [
      "a value that is not a number",
      { readings: [weight({ value: { value: "82", unit: "kg" } })] },
      ["readings", 0, "value", "value"],
    ],
    ["a note with a control character", { note: "Fasted\u0007" }, ["note"]],
    ["a note with a bidirectional override", { note: "Fasted\u202e" }, ["note"]],
  ])("rejects %s as invalid_input on that field", async (_, overrides, path) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      RECORD,
      recordingInput(overrides),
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
      RECORD,
      recordingInput({ userId: user.id }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("denies an agent principal, and a user recording for another user, storing nothing", async () => {
    const user = await ctx.createUser();
    const actor = await ctx.createUser();

    const agent = await ctx.dispatcher.invoke(RECORD, recordingInput(), ctx.as.agent(user.id));
    const other = await ctx.dispatcher.invoke(RECORD, recordingInput(), {
      principal: { kind: "user", id: actor.id },
      subject: { kind: "user", userId: user.id },
    });

    expect([agent, other]).toMatchObject([
      { error: { code: "forbidden" } },
      { error: { code: "forbidden" } },
    ]);
    expect(await readingsOf(user.id)).toEqual([]);
  });

  test("over HTTP, answers 201 when created, 200 when replayed and 422 for a broken rule", async () => {
    const user = await ctx.createUser();
    const post = (body: unknown) =>
      ctx.app.request("/api/capabilities/modules/biometrics/recordReadings", {
        method: "POST",
        headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
        body: JSON.stringify(body),
      });
    const input = recordingInput();

    const created = await post(input);
    const replayed = await post(input);
    const outside = await post(
      recordingInput({ readings: [weight({ value: { value: 5, unit: "kg" } })] }),
    );

    expect([created.status, replayed.status, outside.status]).toEqual([201, 200, 422]);
  });
});
