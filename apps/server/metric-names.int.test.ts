import { grantAdministrator } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { z } from "zod";
import { serverModules } from "./modules.ts";

// The metric list renders measurement names on the server, so it applies the live wording just as
// web does: a renamed standard measurement reads the same everywhere.
const ctx = await createTestContext({ modules: serverModules });

const BIOMETRICS = "modules.biometrics";
const metrics = z.object({ items: z.array(z.object({ id: z.string(), name: z.string() })) });
const draft = z.object({ id: z.string() });

async function invokeOk(
  capabilityId: string,
  input: unknown,
  as: Parameters<typeof ctx.dispatcher.invoke>[2],
): Promise<unknown> {
  const result = await ctx.dispatcher.invoke(capabilityId, input, as);
  if (!result.ok) throw new Error(`${capabilityId} failed: ${result.error.code}`);
  return result.value;
}

/** Publishes a new Biometrics version that customizes `key` to `wording`; returns its id. */
async function publishBiometrics(key: string, wording: string): Promise<string> {
  const administrator = await ctx.createUser();
  await grantAdministrator(ctx.db, ctx, {
    userId: administrator.id,
    grantedBy: { kind: "system", id: "operator" },
  });
  const asAdministrator = {
    principal: { kind: "user", id: administrator.id },
    subject: { kind: "global" },
  } as const;
  const { id } = draft.parse(
    await invokeOk(
      "system.content.createDraft",
      { id: ctx.ids.next(), owner: BIOMETRICS },
      asAdministrator,
    ),
  );
  await invokeOk("system.content.saveEntry", { version: id, key, wording }, asAdministrator);
  await invokeOk("system.content.publishDraft", { id }, asAdministrator);
  return id;
}

async function metricNames(userId: string): Promise<Map<string, string>> {
  const { items } = metrics.parse(await invokeOk("core.metrics.list", {}, ctx.as.user(userId)));
  return new Map(items.map(({ id, name }) => [id, name]));
}

test("a standard measurement's published name is the name the metric list returns", async () => {
  const user = await ctx.createUser();
  await publishBiometrics("modules.biometrics.measurement.weight", "Body weight");

  const names = await metricNames(user.id);

  expect(names.get("modules.biometrics.weight")).toBe("Body weight");
});

test("a custom measurement keeps the name its user gave it", async () => {
  const user = await ctx.createUser();
  const measurementId = ctx.ids.next();
  await invokeOk(
    "modules.biometrics.createMeasurement",
    {
      id: measurementId,
      name: "Glasses of water",
      description: "Water I drink",
      dimension: "count",
    },
    ctx.as.user(user.id),
  );
  await publishBiometrics("modules.biometrics.measurement.weight", "Body weight");

  const names = await metricNames(user.id);

  expect([...names.values()]).toContain("Glasses of water");
});

test("a live name that no longer formats falls back to the default name", async () => {
  const user = await ctx.createUser();
  const version = await publishBiometrics("modules.biometrics.measurement.height", "Stature");
  // Stands in for a release that changed the bundled message under a published customization:
  // saving refuses wording like this, so only the catalogue moving can leave it live.
  await ctx.db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT
        set_config('wellkin.principal_kind', 'system', true),
        set_config('wellkin.principal_id', 'test', true),
        set_config('wellkin.invocation_id', ${ctx.ids.next()}, true),
        set_config('wellkin.correlation_id', ${ctx.ids.next()}, true),
        set_config('wellkin.now', ${ctx.clock.now().toISOString()}, true)
    `);
    await tx.execute(
      sql`UPDATE sys_content.customization SET wording = 'Stature {unit' WHERE version_id = ${version}`,
    );
  });

  const names = await metricNames(user.id);

  expect(names.get("modules.biometrics.height")).toBe("Height");
});
