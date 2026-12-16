import type { Transaction } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

async function recordWaist(userId: string, value: number, takenAt: string) {
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    {
      id: ctx.ids.next(),
      takenAt,
      readings: [{ id: ctx.ids.next(), measurement: "waist", value: { value, unit: "cm" } }],
    },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return z.object({ readings: z.array(z.object({ definition: z.string() })) }).parse(result.value);
}

/** Runs `work` attributed to a system principal, as a write outside any capability must be. */
async function asSystem(work: (tx: Transaction) => Promise<void>) {
  await ctx.db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT
        set_config('wellkin.principal_kind', 'system', true),
        set_config('wellkin.principal_id', 'test', true),
        set_config('wellkin.invocation_id', ${ctx.ids.next()}, true),
        set_config('wellkin.correlation_id', ${ctx.ids.next()}, true),
        set_config('wellkin.now', ${ctx.clock.now().toISOString()}, true)
    `);
    await work(tx);
  });
}

/**
 * Gives waist a new current definition. No capability changes a standard measurement's definition
 * (custom measurements come later), so this writes the tables directly.
 */
async function redefineWaist() {
  const id = ctx.ids.next();
  await asSystem(async (tx) => {
    await tx.execute(sql`
      UPDATE mod_biometrics.measurement_definition SET current = false, version = version + 1
      WHERE measurement_id = 'waist' AND current
    `);
    await tx.execute(sql`
      INSERT INTO mod_biometrics.measurement_definition
        (id, measurement_id, value_type, canonical_unit, current, created_at, updated_at)
      VALUES (${id}, 'waist', 'quantity', 'cm', true, ${ctx.clock.now()}, ${ctx.clock.now()})
    `);
  });
  return id;
}

describe("readings under a measurement's earlier definition", () => {
  test("are kept and listed with their definition, but are not the measurement's metric values", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);
    const earlier = await recordWaist(user.id, 92, "2026-02-01T08:00:00.000Z");
    const current = await redefineWaist();
    const later = await recordWaist(user.id, 90, "2026-02-20T08:00:00.000Z");

    const listed = await ctx.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: "waist" },
      as,
    );
    const values = await ctx.dispatcher.invoke(
      "modules.biometrics.metricValues",
      { metricId: "modules.biometrics.waist" },
      as,
    );

    expect(later.readings[0]?.definition).toBe(current);
    expect(earlier.readings[0]?.definition).not.toBe(current);
    expect(listed).toMatchObject({
      ok: true,
      value: {
        items: [
          { value: { value: 90 }, definition: current },
          { value: { value: 92 }, definition: earlier.readings[0]?.definition },
        ],
      },
    });
    expect(values).toEqual({
      ok: true,
      value: [{ takenAt: "2026-02-20T08:00:00.000Z", value: { value: 90, unit: "cm" } }],
    });
  });
});
