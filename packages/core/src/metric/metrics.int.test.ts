import { describe, expect, test } from "vitest";
import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { createTestContext } from "../../testing.ts";
import { fixtureModule } from "../module/fixture-module.ts";

const ctx = await createTestContext({ modules: [fixtureModule] });
const bare = await createTestContext();

describe("core.metrics.list", () => {
  test("lists every registered module's metrics with their names resolved", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            id: "modules.fixture.weight",
            name: "Fixture weight",
            dimension: "mass",
            canonicalUnit: "kg",
            precision: { kg: 0.1, lb: 0.1 },
            limits: null,
            kind: "level",
            values: "modules.fixture.metricValues",
          },
        ],
      },
    });
  });

  test("lists a module's metrics for the user only, after its static ones", async () => {
    const owner = await ctx.createUser();
    const other = await ctx.createUser();
    await ctx.dispatcher.invoke(
      "modules.fixture.trackScale",
      { measurement: "left-shoulder", name: "Left shoulder discomfort", min: 0, max: 5 },
      ctx.as.user(owner.id),
    );

    const owners = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(owner.id));
    const others = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(other.id));

    expect(owners).toMatchObject({
      ok: true,
      value: {
        items: [
          { id: "modules.fixture.weight", name: "Fixture weight" },
          { id: "modules.fixture.left-shoulder", name: "Left shoulder discomfort" },
        ],
      },
    });
    expect(others).toMatchObject({
      ok: true,
      value: { items: [{ id: "modules.fixture.weight" }] },
    });
  });

  test("lists a scale metric with its bounds and a unit naming them", async () => {
    const user = await ctx.createUser();
    await ctx.dispatcher.invoke(
      "modules.fixture.trackScale",
      { measurement: "left-shoulder", name: "Left shoulder discomfort", min: 0, max: 5 },
      ctx.as.user(user.id),
    );

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          { id: "modules.fixture.weight", dimension: "mass" },
          {
            id: "modules.fixture.left-shoulder",
            name: "Left shoulder discomfort",
            dimension: null,
            canonicalUnit: "scale:0-5",
            precision: { "scale:0-5": 1 },
            limits: { min: { value: 0, unit: "scale:0-5" }, max: { value: 5, unit: "scale:0-5" } },
            kind: "level",
            values: "modules.fixture.metricValues",
          },
        ],
      },
    });
  });

  test("lists a scale metric under its new unit once its bounds change", async () => {
    const user = await ctx.createUser();
    const track = (max: number) =>
      ctx.dispatcher.invoke(
        "modules.fixture.trackScale",
        { measurement: "left-shoulder", name: "Left shoulder discomfort", min: 0, max },
        ctx.as.user(user.id),
      );
    await track(5);
    await track(10);

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          { id: "modules.fixture.weight" },
          { id: "modules.fixture.left-shoulder", canonicalUnit: "scale:0-10" },
        ],
      },
    });
  });

  test("fails as internal when a module offers the user a metric that breaks the contract", async () => {
    const user = await ctx.createUser();
    await ctx.dispatcher.invoke(
      "modules.fixture.trackScale",
      { measurement: "upside-down", name: "Upside down", min: 5, max: 0 },
      ctx.as.user(user.id),
    );

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "internal" } });
  });

  test("is empty when no module offers a metric", async () => {
    const user = await bare.createUser();

    const result = await bare.dispatcher.invoke("core.metrics.list", {}, bare.as.user(user.id));

    expect(result).toEqual({ ok: true, value: { items: [] } });
  });

  test("is denied to an agent", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.metrics.list", {}, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("refuses unknown input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "core.metrics.list",
      { userId: user.id },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });
});

describe("a module reading another's metric through ctx.invoke", () => {
  test("gets the declaring module's values", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "modules.fixture.probe",
      {
        capabilityId: "modules.fixture.metricValues",
        input: { metricId: "modules.fixture.weight" },
      },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        result: {
          ok: true,
          value: [{ takenAt: "2026-02-01T08:00:00.000Z", value: { value: 82.4, unit: "kg" } }],
        },
        // The caller's own schema is restored once the nested call returns.
        schema: "mod_fixture",
      },
    });
  });

  test("gets a typed unavailable, not a throw, when the module is missing", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "modules.fixture.probe",
      { capabilityId: "modules.gone.metricValues", input: { metricId: "modules.gone.weight" } },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { result: { ok: false, error: { code: "unavailable" } } },
    });
  });

  test("gets the nested failure as a Result", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "modules.fixture.probe",
      { capabilityId: "modules.fixture.metricValues", input: { metric: "weight" } },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { result: { ok: false, error: { code: "invalid_input" } } },
    });
  });

  test("cannot run a command: invoke is queries only", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "modules.fixture.probe",
      { capabilityId: "core.prefs.update", input: {} },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { result: { ok: false, error: { code: "forbidden" } } },
    });
  });

  test("logs the nested invocation under its parent", async () => {
    const user = await ctx.createUser();

    await ctx.dispatcher.invoke(
      "modules.fixture.probe",
      {
        capabilityId: "modules.fixture.metricValues",
        input: { metricId: "modules.fixture.weight" },
      },
      ctx.as.user(user.id),
    );

    const [nested, parent] = ctx.logs.slice(-2).map(({ fields }) => fields);
    expect(nested).toMatchObject({
      capabilityId: "modules.fixture.metricValues",
      parentInvocationId: parent?.["invocationId"],
      correlationId: parent?.["correlationId"],
      outcome: "ok",
    });
    expect(parent).toMatchObject({ capabilityId: "modules.fixture.probe", outcome: "ok" });
  });
});

// Stands in for the content module: a published name that uses a parameter it is never given.
const liveCustomizations = defineCapability({
  id: "system.content.liveCustomizations",
  kind: "query",
  description: "Published wording.",
  input: z.strictObject({}),
  output: z.object({ items: z.array(z.object({ key: z.string(), wording: z.string() })) }),
  handler: async () => ({
    items: [{ key: "modules.fixture.weight", wording: "Weight on {night}" }],
  }),
});
const published = await createTestContext({
  modules: [fixtureModule],
  capabilities: [liveCustomizations],
});

describe("core.metrics.list with published wording", () => {
  test("names a metric by its default when the published name doesn't fit, and logs why", async () => {
    const user = await published.createUser();

    const result = await published.dispatcher.invoke(
      "core.metrics.list",
      {},
      published.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: { items: [{ id: "modules.fixture.weight", name: "Fixture weight" }] },
    });
    expect(published.logs).toContainEqual({
      level: "warn",
      message: "text.fallback",
      fields: expect.objectContaining({
        key: "modules.fixture.weight",
        reason: "invalid",
        sourceId: "system.content.liveCustomizations",
      }),
    });
  });
});
