import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { createTestContext } from "../../testing.ts";
import { UnitSystem } from "../user/user.ts";
import { findUserById, insertUser } from "../user/user-store.ts";
import { defineCapability } from "./capability.ts";
import type { Invocation } from "./dispatcher.ts";
import { CapabilityError } from "./result.ts";
import { CreateOutcome, outcome } from "./outcome.ts";

const SECRET = "connection to 10.0.0.7 failed for value 82.4";
const ORPHAN_ID = "019ca8bb-b5c0-7000-8000-0000000000aa";

const explodes = defineCapability({
  id: "test.explodes",
  kind: "query",
  description: "Throws an unexpected error.",
  input: z.object({}),
  output: z.object({}),
  handler: () => Promise.reject(new Error(SECRET)),
});

const readsTracing = defineCapability({
  id: "test.readsTracing",
  kind: "query",
  description: "Returns the tracing settings visible inside its transaction.",
  input: z.object({}),
  output: z.object({ settings: z.record(z.string(), z.string()) }),
  async handler(ctx) {
    const { rows } = await ctx.db.execute<Record<string, string>>(sql`
      SELECT current_setting('wellkin.principal_kind') AS "principalKind",
             current_setting('wellkin.principal_id') AS "principalId",
             current_setting('wellkin.invocation_id') AS "invocationId",
             current_setting('wellkin.correlation_id') AS "correlationId"
    `);
    return { settings: rows[0] ?? {} };
  },
});

const newUser = { displayName: "Orphan", unitSystem: UnitSystem.Metric, timeZone: "UTC" };
const fixedIds = {
  clock: { now: () => new Date("2026-03-01T00:00:00Z") },
  ids: { next: () => ORPHAN_ID },
};

const writesThenFails = defineCapability({
  id: "test.writesThenFails",
  kind: "command",
  description: "Writes a row, then fails with a contract error.",
  input: z.object({}),
  output: z.object({}),
  async handler(ctx) {
    await insertUser(ctx.db, fixedIds, newUser);
    throw new CapabilityError("conflict", "Fails after writing");
  },
});

const queryWrites = defineCapability({
  id: "test.queryWrites",
  kind: "query",
  description: "A query that wrongly tries to write.",
  input: z.object({}),
  output: z.object({}),
  async handler(ctx) {
    await insertUser(ctx.db, fixedIds, newUser);
    return {};
  },
});

const reportsOutcome = defineCapability({
  id: "test.reportsOutcome",
  kind: "command",
  description: "Reports the create outcome it is asked to.",
  input: z.object({ replay: z.boolean() }),
  output: z.object({ id: z.string() }),
  handler: async (_ctx, { replay }) =>
    outcome(replay ? CreateOutcome.Replayed : CreateOutcome.Created, { id: "x" }),
});

const ctx = await createTestContext({
  capabilities: [explodes, readsTracing, writesThenFails, queryWrites, reportsOutcome],
});

async function tracingSeenBy(invocation: Invocation): Promise<Record<string, string>> {
  const result = await ctx.dispatcher.invoke("test.readsTracing", {}, invocation);
  if (!result.ok) throw new Error(`readsTracing failed: ${result.error.code}`);
  return readsTracing.output.parse(result.value).settings;
}

describe("dispatcher", () => {
  test("a thrown error is logged and returned as internal without leaking", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("test.explodes", {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: false,
      error: { code: "internal", message: "The capability failed unexpectedly" },
    });
    const logged = ctx.logs.find((line) => line.message === "capability.failed");
    expect(logged).toMatchObject({
      level: "error",
      fields: { capabilityId: "test.explodes", outcome: "internal", error: { name: "Error" } },
    });
    expect(JSON.stringify(ctx.logs)).not.toContain(SECRET);
  });

  test("sets the principal and both tracing ids in the transaction", async () => {
    const user = await ctx.createUser();

    const seen = await tracingSeenBy({
      ...ctx.as.user(user.id),
      correlationId: "corr-from-caller",
    });

    expect(seen).toEqual({
      principalKind: "user",
      principalId: user.id,
      invocationId: ctx.logs.at(-1)?.fields.invocationId,
      correlationId: "corr-from-caller",
    });
  });

  test("generates distinct correlation and invocation ids when the caller sends none", async () => {
    const user = await ctx.createUser();

    const first = await tracingSeenBy(ctx.as.user(user.id));
    const second = await tracingSeenBy(ctx.as.user(user.id));

    const ids = [first, second].flatMap((seen) => [seen.invocationId, seen.correlationId]);
    expect(ids.every((id) => typeof id === "string" && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(4);
  });

  test("a command that fails rolls back everything it wrote", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("test.writesThenFails", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await findUserById(ctx.db, ORPHAN_ID)).toBeNull();
  });

  test("a query runs read-only, so a write inside it fails as internal", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("test.queryWrites", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "internal" } });
    expect(await findUserById(ctx.db, ORPHAN_ID)).toBeNull();
  });

  test("a create's outcome becomes the Result's meta.outcome", async () => {
    const user = await ctx.createUser();
    const as = ctx.as.user(user.id);

    expect(await ctx.dispatcher.invoke("test.reportsOutcome", { replay: false }, as)).toEqual({
      ok: true,
      value: { id: "x" },
      meta: { outcome: "created" },
    });
    expect(await ctx.dispatcher.invoke("test.reportsOutcome", { replay: true }, as)).toEqual({
      ok: true,
      value: { id: "x" },
      meta: { outcome: "replayed" },
    });
  });

  test("an unknown capability id is unavailable", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.nope", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });
});
