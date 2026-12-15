import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const CREATE = "modules.biometrics.createMeasure";
const LIST_MEASURES = "modules.biometrics.listMeasures";

function measureInput(overrides: Record<string, unknown> = {}) {
  return {
    id: ctx.ids.next(),
    name: "Left shoulder discomfort",
    description: "How far I can raise my left arm before it hurts.",
    dimension: "length",
    ...overrides,
  };
}

async function measuresOf(userId: string) {
  const result = await ctx.dispatcher.invoke(LIST_MEASURES, {}, ctx.as.user(userId));
  if (!result.ok) throw new Error(`listMeasures failed: ${result.error.code}`);
  return z.object({ items: z.array(z.looseObject({ id: z.string() })) }).parse(result.value).items;
}

const customOf = async (userId: string) =>
  (await measuresOf(userId)).filter(({ id }) => !/^[a-z-]+$/.test(id));

describe("modules.biometrics.createMeasure", () => {
  test("creates a custom quantity measure the user owns, listed after the standard and derived ones", async () => {
    const user = await ctx.createUser();
    const input = measureInput({ name: "  Shoulder reach ", description: " Arm raised. " });

    const result = await ctx.dispatcher.invoke(CREATE, input, ctx.as.user(user.id));

    const created = {
      id: input.id,
      origin: "custom",
      name: "Shoulder reach",
      description: "Arm raised.",
      version: 1,
      hasReadings: false,
      hasEarlierReadings: false,
      definition: expect.any(String),
      dimension: "length",
      canonicalUnit: "cm",
      precision: { cm: 0.1, in: 0.25 },
      limits: { min: { value: 0, unit: "cm" }, max: { value: 10_000, unit: "cm" } },
      minChartSpan: { value: 2, unit: "cm" },
      scale: null,
      recordable: true,
      inputs: [],
    };
    expect(result).toEqual({ ok: true, value: created, meta: { outcome: "created" } });
    const listed = await measuresOf(user.id);
    expect(listed.at(-1)).toEqual(created);
    expect(listed.at(0)).toMatchObject({ id: "weight", origin: "standard" });
  });

  test("creates a unitless count, never negative", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      measureInput({ name: "Glasses of water", description: "", dimension: "count" }),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        description: "",
        dimension: "count",
        canonicalUnit: "count",
        limits: { min: { value: 0, unit: "count" } },
      },
    });
  });

  test("a user makes at most 100 custom measures", async () => {
    const user = await ctx.createUser();
    for (let index = 0; index < 100; index += 1) {
      const made = await ctx.dispatcher.invoke(
        CREATE,
        measureInput({ name: `Measure ${index}` }),
        ctx.as.user(user.id),
      );
      expect(made).toMatchObject({ ok: true });
    }

    const result = await ctx.dispatcher.invoke(CREATE, measureInput(), ctx.as.user(user.id));
    const otherUser = await ctx.createUser();
    const theirs = await ctx.dispatcher.invoke(CREATE, measureInput(), ctx.as.user(otherUser.id));

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "id", rule: "too_many" }] },
      },
    });
    expect(theirs).toMatchObject({ ok: true });
    expect(await customOf(user.id)).toHaveLength(100);
    // 101 sequential commands; under the full suite's database load this outruns the 5 s default.
  }, 30_000);

  test("is idempotent on the id: a retry replays, different input under it is a conflict, another user's id not found", async () => {
    const user = await ctx.createUser();
    const input = measureInput();
    await ctx.dispatcher.invoke(CREATE, input, ctx.as.user(user.id));

    const retry = await ctx.dispatcher.invoke(CREATE, input, ctx.as.user(user.id));
    const changed = await ctx.dispatcher.invoke(
      CREATE,
      { ...input, dimension: "mass" },
      ctx.as.user(user.id),
    );
    const otherUser = await ctx.createUser();
    const taken = await ctx.dispatcher.invoke(CREATE, input, ctx.as.user(otherUser.id));

    expect(retry).toMatchObject({
      ok: true,
      value: { id: input.id },
      meta: { outcome: "replayed" },
    });
    expect(changed).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(taken).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await customOf(user.id)).toHaveLength(1);
    expect(await customOf(otherUser.id)).toEqual([]);
  });

  test("is visible only to its owner", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();

    await ctx.dispatcher.invoke(CREATE, measureInput(), ctx.as.user(owner.id));

    expect(await customOf(owner.id)).toHaveLength(1);
    expect(await customOf(other.id)).toEqual([]);
  });

  test.each([
    ["a blank name", { name: "   " }, "name", "required"],
    ["a name over 80 characters", { name: "x".repeat(81) }, "name", "too_long"],
    [
      "a description over 500 characters",
      { description: "x".repeat(501) },
      "description",
      "too_long",
    ],
  ])("rejects %s as rule_violation, creating nothing", async (_, overrides, field, rule) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      measureInput(overrides),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
    });
    expect(await customOf(user.id)).toEqual([]);
  });

  test.each([
    ["an unsupported dimension", { dimension: "volume" }, ["dimension"]],
    // Derived measures' dimensions: their values are only ever calculated.
    ["the body mass index dimension", { dimension: "body-mass-index" }, ["dimension"]],
    ["the ratio dimension", { dimension: "ratio" }, ["dimension"]],
    ["an id that is not a UUIDv7", { id: "shoulder" }, ["id"]],
  ])("rejects %s as invalid_input on that field", async (_, overrides, path) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      CREATE,
      measureInput(overrides),
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
  });

  test("records the measure's creation in its history", async () => {
    const user = await ctx.createUser();
    const input = measureInput();

    await ctx.dispatcher.invoke(CREATE, input, ctx.as.user(user.id));

    // History has no read capability in v1: the history table is its only observable outcome.
    const history = await ctx.db.execute(sql`
      SELECT op, principal_id, snapshot ->> 'name' AS name
      FROM mod_biometrics.measure_history WHERE entity_id = ${input.id}
    `);
    expect(history.rows).toEqual([
      { op: "insert", principal_id: user.id, name: "Left shoulder discomfort" },
    ]);
  });

  test("denies an agent principal, even for the user", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(CREATE, measureInput(), ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
