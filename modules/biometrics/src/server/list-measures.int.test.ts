import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { biometricsServer, createBiometricsServer } from "../../server.ts";

const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST_MEASURES = "modules.biometrics.listMeasures";

describe("modules.biometrics.listMeasures", () => {
  test("lists the catalogue's measures in catalogue order, values in canonical units", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST_MEASURES, {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            id: "weight",
            nameKey: "modules.biometrics.measure.weight",
            dimension: "mass",
            canonicalUnit: "kg",
            precision: { kg: 0.1, lb: 0.1 },
            limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
            minChartSpan: { value: 2, unit: "kg" },
          },
          {
            id: "body-fat",
            nameKey: "modules.biometrics.measure.body-fat",
            dimension: "percent",
            canonicalUnit: "percent",
            precision: { percent: 0.1 },
            limits: { min: { value: 0, unit: "percent" }, max: { value: 100, unit: "percent" } },
            minChartSpan: { value: 1, unit: "percent" },
          },
          {
            id: "waist",
            nameKey: "modules.biometrics.measure.waist",
            dimension: "length",
            canonicalUnit: "cm",
            precision: { cm: 0.1, in: 0.25 },
            limits: { min: { value: 40, unit: "cm" }, max: { value: 250, unit: "cm" } },
            minChartSpan: { value: 2, unit: "cm" },
          },
        ],
      },
    });
  });

  test("rejects input it does not declare as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_MEASURES,
      { userId: user.id },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("denies an agent principal, even on a user's own data", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(LIST_MEASURES, {}, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("forbids a user acting on another user", async () => {
    const reader = await ctx.createUser();
    const owner = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_MEASURES,
      {},
      { principal: { kind: "user", id: reader.id }, subject: { kind: "user", userId: owner.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("is served over HTTP at its generated route", async () => {
    const user = await ctx.createUser();

    const response = await ctx.app.request("/api/capabilities/modules/biometrics/listMeasures", {
      method: "POST",
      headers: { "content-type": "application/json", "x-wellkin-dev-user": user.id },
      body: "{}",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      value: { items: [{ id: "weight" }, { id: "body-fat" }, { id: "waist" }] },
    });
  });
});

describe("limits overridden by config", () => {
  test("replace the catalogue's defaults for that measure only", async () => {
    const configured = await createTestContext({
      modules: [createBiometricsServer({ limits: { weight: { min: 30, max: 250 } } })],
    });
    const user = await configured.createUser();

    const result = await configured.dispatcher.invoke(
      LIST_MEASURES,
      {},
      configured.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          {
            id: "weight",
            limits: { min: { value: 30, unit: "kg" }, max: { value: 250, unit: "kg" } },
          },
          { id: "body-fat", limits: { min: { value: 0 }, max: { value: 100 } } },
          { id: "waist", limits: { min: { value: 40 }, max: { value: 250 } } },
        ],
      },
    });
  });

  test("are refused at startup when min is not below max", () => {
    expect(() => createBiometricsServer({ limits: { waist: { min: 90, max: 90 } } })).toThrow(
      "Limits for measure waist must have min below max",
    );
  });
});
