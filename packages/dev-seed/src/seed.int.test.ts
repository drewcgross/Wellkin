import { createTestContext, createTestDatabase, sequentialIds } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { PersonaKey, personas, personaUserId, seedPersonas } from "../index.ts";

const ANCHOR = new Date("2026-03-01T09:30:00Z");
const ctx = await createTestContext({ now: ANCHOR });

const ALL_KEYS = personas.map((persona) => persona.key);

describe("seedPersonas", () => {
  test("seeds the five scenarios in order", () => {
    expect(ALL_KEYS).toEqual(["new", "sparse", "long-history", "imperial-far-tz", "edge"]);
  });

  test("creates each persona's user, readable through core capabilities as that user", async () => {
    const report = await seedPersonas(ctx.db, { anchor: ANCHOR });

    expect(report.created).toEqual(ALL_KEYS);
    for (const persona of personas) {
      const as = ctx.as.user(personaUserId(persona.key));
      expect(await ctx.dispatcher.invoke("core.user.get", {}, as)).toEqual({
        ok: true,
        value: { id: personaUserId(persona.key), displayName: persona.displayName },
      });
    }
    expect(
      await ctx.dispatcher.invoke(
        "core.prefs.get",
        {},
        ctx.as.user(personaUserId(PersonaKey.ImperialFarTz)),
      ),
    ).toMatchObject({ ok: true, value: { unitSystem: "imperial", timeZone: "Pacific/Auckland" } });
  });

  test("skips personas whose users already exist", async () => {
    const report = await seedPersonas(ctx.db, { anchor: ANCHOR });

    expect(report).toMatchObject({ created: [], skipped: ALL_KEYS });
  });

  test("writes as the seed principal with fresh invocation and correlation ids", async () => {
    const { db } = await createTestDatabase();
    const ids = sequentialIds(ctx.clock);

    const report = await seedPersonas(db, { anchor: ANCHOR, ids });

    expect(report.tracing).toEqual({
      principal: { kind: "seed", id: "dev-seed" },
      invocationId: "019ca8bb-b5c0-7000-8000-000000000001",
      correlationId: "019ca8bb-b5c0-7000-8000-000000000002",
    });
  });

  test("seeds only the personas asked for", async () => {
    const { db } = await createTestDatabase();

    const report = await seedPersonas(db, { anchor: ANCHOR, personas: [PersonaKey.Edge] });

    expect(report).toMatchObject({ created: ["edge"], skipped: [] });
  });

  test("is deterministic for an anchor: two fresh databases get identical rows", async () => {
    const [first, second] = [await createTestDatabase(), await createTestDatabase()];
    await seedPersonas(first.db, { anchor: ANCHOR });
    await seedPersonas(second.db, { anchor: ANCHOR });

    // Read raw: the rows themselves, timestamps included, are what must match.
    const rows = (db: typeof first.db) =>
      db.execute("SELECT * FROM core.user ORDER BY id").then((result) => result.rows);

    const firstRows = await rows(first.db);
    expect(firstRows).toHaveLength(5);
    expect(await rows(second.db)).toEqual(firstRows);
  });
});

describe("personaUserId", () => {
  test("is the UUIDv5 of the persona key, stable across runs", () => {
    expect(personaUserId(PersonaKey.New)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(new Set(ALL_KEYS.map(personaUserId)).size).toBe(5);
  });
});
