import { describe, expect, test } from "vitest";
import { DEV_USER_HEADER } from "../http/headers.ts";
import { capabilityPath } from "../http/openapi.ts";
import type { DeclaredMetric } from "../metric/metric.ts";
import { capabilitiesOf, type ServerModule } from "../module/server-module.ts";
import { createTestContext } from "./test-context.ts";

/**
 * The part of the wellness module conformance suite (spec #21 "Testing Decisions") that runs the
 * module behind the real dispatcher and Postgres: its metrics projection, and its going dark.
 * Every module calls it from an `*.int.test.ts` file with its server manifest.
 */
export function describeModuleRuntimeConformance(server: ServerModule) {
  // Created once for the file; each test awaits it.
  const context = createTestContext({ modules: [server] });

  describe(`module ${server.id} conforms at runtime`, () => {
    test("core.metrics.list projects each declared metric, and its values capability answers in the metric-values shape", async () => {
      const live = await context;
      const user = await live.createUser();

      const listed = await live.dispatcher.invoke("core.metrics.list", {}, live.as.user(user.id));

      // A fresh user has none of their own metrics yet, so exactly the declared ones are listed.
      expect(listed).toEqual({
        ok: true,
        value: { items: (server.metrics ?? []).map((metric) => listedAs(server, metric)) },
      });
      for (const metric of server.metrics ?? []) {
        const values = await live.dispatcher.invoke(
          metric.values,
          { metricId: metric.id, from: "2026-01-01T00:00:00.000Z" },
          live.as.user(user.id),
        );
        expect(values).toEqual({ ok: true, value: [] });
      }
    });

    test("unregistered, every capability answers unavailable (503) and its metrics are no longer listed", async () => {
      const live = await context;
      const dark = live.registering([]);
      const user = await live.createUser();

      for (const { id } of capabilitiesOf(server, [server])) {
        const response = await dark.app.request(capabilityPath(id), {
          method: "POST",
          headers: { "content-type": "application/json", [DEV_USER_HEADER]: user.id },
          body: "{}",
        });
        expect({ id, status: response.status, body: await response.json() }).toEqual({
          id,
          status: 503,
          body: { ok: false, error: { code: "unavailable", message: "Capability unavailable" } },
        });
      }
      expect(await dark.dispatcher.invoke("core.metrics.list", {}, live.as.user(user.id))).toEqual({
        ok: true,
        value: { items: [] },
      });
    });
  });
}

/** `metric` as `core.metrics.list` should project it, from the declaration alone. */
function listedAs(server: ServerModule, metric: DeclaredMetric) {
  const name = typeof metric.name === "string" ? server.messages[metric.name] : metric.name.text;
  if ("scale" in metric) {
    const unit = `scale:${metric.scale.min}-${metric.scale.max}`;
    return {
      id: metric.id,
      name,
      dimension: null,
      canonicalUnit: unit,
      precision: { [unit]: 1 },
      limits: { min: { value: metric.scale.min, unit }, max: { value: metric.scale.max, unit } },
      kind: "level",
      values: metric.values,
    };
  }
  return {
    id: metric.id,
    name,
    dimension: metric.dimension,
    canonicalUnit: metric.canonicalUnit,
    precision: metric.precision,
    limits: metric.limits
      ? {
          min: { value: metric.limits.min, unit: metric.canonicalUnit },
          max: { value: metric.limits.max, unit: metric.canonicalUnit },
        }
      : null,
    kind: metric.kind,
    values: metric.values,
  };
}
