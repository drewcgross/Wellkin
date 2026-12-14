import { describe, expect, test } from "vitest";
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
