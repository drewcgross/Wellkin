import { describe, expect, test } from "vitest";
import { migrateModules } from "../../server.ts";
import { createTestContext } from "../../testing.ts";
import { fixtureModule } from "./fixture-module.ts";

const ctx = await createTestContext({ modules: [fixtureModule] });

describe("a registered wellness module", () => {
  test("is migrated into its own schema, then its afterMigrate hook runs", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("modules.fixture.inspect", {}, ctx.as.user(user.id));

    expect(result).toEqual({ ok: true, value: { schema: "mod_fixture", markers: 1 } });
  });

  test("migrates idempotently when migrated again", async () => {
    const user = await ctx.createUser();

    await migrateModules(ctx.db, [fixtureModule]);
    const result = await ctx.dispatcher.invoke("modules.fixture.inspect", {}, ctx.as.user(user.id));

    expect(result).toEqual({ ok: true, value: { schema: "mod_fixture", markers: 1 } });
  });

  test("leaves core capabilities outside any module schema", async () => {
    const user = await ctx.createUser({ timeZone: "Europe/Paris" });

    const result = await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.user(user.id));

    expect(result).toEqual({ ok: true, value: { unitSystem: "metric", timeZone: "Europe/Paris" } });
  });
});
