import { plainDateIn, plainTimeIn } from "@wellkin/core";
import { findAdministratorGrant, migrateModules } from "@wellkin/core/server";
import { createTestContext, createTestDatabase, sequentialIds } from "@wellkin/core/testing";
import { measurementList } from "@wellkin/biometrics/seed";
import { PersonaKey, personas, personaUserId, seedPersonas } from "@wellkin/dev-seed";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { serverModules } from "./modules.ts";

// Seeding personas writes every module's data, so it is tested where the modules are composed.
const ANCHOR = new Date("2026-03-01T09:30:00Z");
const ctx = await createTestContext({ now: ANCHOR, modules: serverModules });

const ALL_KEYS = personas.map((persona) => persona.key);
// The catalogue as the dev seed's deployment configures it: its ids and limits, canonical units.
// Derived measurements have no readings of their own, so only the recorded ones are seeded.
const CATALOGUE = measurementList().items.filter(({ recordable }) => recordable);
const MEASUREMENTS: string[] = CATALOGUE.map(({ id }) => id);
const LIMITS = new Map<string, { min: number; max: number }>(
  CATALOGUE.map(({ id, limits }) => [id, { min: limits.min.value, max: limits.max.value }]),
);
const DAY_MS = 86_400_000;

const reading = z.object({
  id: z.uuidv7(),
  measurement: z.string(),
  value: z.object({ value: z.number(), unit: z.string() }),
  takenAt: z.iso.datetime(),
  note: z.string().min(1).max(500).nullable(),
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
const page = z.object({ items: z.array(reading), nextCursor: z.string().nullable() });
type Reading = z.infer<typeof reading>;

/** Every reading of `measurement` the persona's user sees, newest first, through `listReadings`. */
async function readingsOf(key: PersonaKey, measurement: string): Promise<Reading[]> {
  const items: Reading[] = [];
  let cursor: string | undefined;
  do {
    const result = await ctx.dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement, limit: 100, ...(cursor ? { cursor } : {}) },
      ctx.as.user(personaUserId(key)),
    );
    if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
    const parsed = page.parse(result.value);
    items.push(...parsed.items);
    cursor = parsed.nextCursor ?? undefined;
  } while (cursor);
  return items;
}

async function allReadingsOf(key: PersonaKey): Promise<Reading[]> {
  return (
    await Promise.all(MEASUREMENTS.map((measurement) => readingsOf(key, measurement)))
  ).flat();
}

/** Invokes `capabilityId` as Admin on the global subject, as the Content Studio does. */
async function administer(capabilityId: string, input: unknown): Promise<unknown> {
  const result = await ctx.dispatcher.invoke(capabilityId, input, {
    principal: { kind: "user", id: personaUserId(PersonaKey.Admin) },
    subject: { kind: "global" },
  });
  if (!result.ok) throw new Error(`${capabilityId} failed: ${result.error.code}`);
  return result.value;
}

const version = z.object({
  id: z.string(),
  number: z.number(),
  description: z.string().nullable(),
  state: z.string(),
});

/** Every Biometrics content version, newest first. */
async function biometricsVersions() {
  const listed = await administer("system.content.listVersions", {
    owner: "modules.biometrics",
  });
  return z.object({ items: z.array(version) }).parse(listed).items;
}

/** A Biometrics version's customizations as [measurement key, wording], in catalogue order. */
async function customizationsOf(id: string) {
  const listed = await administer("system.content.versionCustomizations", { version: id });
  return z
    .object({ items: z.array(z.object({ key: z.string(), wording: z.string() })) })
    .parse(listed)
    .items.map(({ key, wording }) => [key.replace("modules.biometrics.measurement.", ""), wording]);
}

const timeZoneOf = (key: PersonaKey) => personas.find((persona) => persona.key === key)?.timeZone;

describe("seedPersonas", () => {
  test("seeds the six scenarios in order", () => {
    expect(ALL_KEYS).toEqual(["new", "sparse", "long-history", "imperial-far-tz", "edge", "admin"]);
  });

  test("creates each persona's user, readable through core capabilities as that user", async () => {
    const report = await seedPersonas(ctx.db, { anchor: ANCHOR });

    expect(report.created).toEqual(ALL_KEYS);
    for (const persona of personas) {
      const as = ctx.as.user(personaUserId(persona.key));
      expect(await ctx.dispatcher.invoke("core.user.get", {}, as)).toEqual({
        ok: true,
        value: { id: personaUserId(persona.key), administrator: expect.any(Boolean) },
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

  test("Admin is the only administrator, granted by the seed at the anchor", async () => {
    const administrators = [];
    for (const key of ALL_KEYS) {
      const result = await ctx.dispatcher.invoke(
        "core.user.get",
        {},
        ctx.as.user(personaUserId(key)),
      );
      if (result.ok && z.object({ administrator: z.boolean() }).parse(result.value).administrator) {
        administrators.push(key);
      }
    }

    expect(administrators).toEqual([PersonaKey.Admin]);
    expect(await findAdministratorGrant(ctx.db, personaUserId(PersonaKey.Admin))).toEqual({
      userId: personaUserId(PersonaKey.Admin),
      grantedAt: ANCHOR,
      grantedBy: { kind: "seed", id: "dev-seed" },
    });
  });

  test("Biometrics has a past, a live and two draft versions, newest first", async () => {
    expect(await biometricsVersions()).toEqual([
      expect.objectContaining({ number: 4, state: "draft", description: "Clearer pain wording" }),
      expect.objectContaining({ number: 3, state: "draft", description: "Gentler soreness" }),
      expect.objectContaining({ number: 2, state: "live", description: "Plainer check-in scales" }),
      expect.objectContaining({ number: 1, state: "past", description: "First wording pass" }),
    ]);
  });

  test("each Biometrics version has its own customizations; drafts build on the live one", async () => {
    const [fourth, third, live, past] = await biometricsVersions();

    expect(await customizationsOf(past?.id ?? "")).toEqual([
      ["energy.description", "How much energy you have today."],
    ]);
    expect(await customizationsOf(live?.id ?? "")).toEqual([
      ["energy.description", "How energetic you feel."],
      ["fatigue.description", "How worn out you feel."],
    ]);
    expect(await customizationsOf(third?.id ?? "")).toEqual([
      ["energy.description", "How energetic you feel."],
      ["fatigue.description", "How worn out you feel."],
      ["soreness.description", "How achy your muscles feel."],
    ]);
    expect(await customizationsOf(fourth?.id ?? "")).toEqual([
      ["energy.description", "How energetic you feel."],
      ["fatigue.description", "How worn out you feel."],
      ["pain.description", "How much it hurts right now."],
    ]);
  });

  test("every user sees the live Biometrics wording", async () => {
    const result = await ctx.dispatcher.invoke(
      "system.content.liveCustomizations",
      {},
      ctx.as.user(personaUserId(PersonaKey.New)),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          {
            key: "modules.biometrics.measurement.energy.description",
            wording: "How energetic you feel.",
          },
          {
            key: "modules.biometrics.measurement.fatigue.description",
            wording: "How worn out you feel.",
          },
        ],
      },
    });
  });

  test("the sample versions and live pointer are attributed to Admin", async () => {
    const { rows } = await ctx.db.execute(
      `SELECT DISTINCT principal_kind, principal_id FROM (
         SELECT principal_kind, principal_id FROM sys_content.version_history
         UNION ALL SELECT principal_kind, principal_id FROM sys_content.customization_history
         UNION ALL SELECT principal_kind, principal_id FROM sys_content.live_version_history) h`,
    );

    expect(rows).toEqual([
      { principal_kind: "user", principal_id: personaUserId(PersonaKey.Admin) },
    ]);
  });

  test("Admin has no wellness data", async () => {
    expect(await allReadingsOf(PersonaKey.Admin)).toEqual([]);
  });

  test("every seeded reading reads back valid: within limits, not after the anchor", async () => {
    for (const key of ALL_KEYS) {
      for (const item of await allReadingsOf(key)) {
        const limits = LIMITS.get(item.measurement);
        expect(limits).toBeDefined();
        expect(item.value.value).toBeGreaterThanOrEqual(limits?.min ?? Number.NaN);
        expect(item.value.value).toBeLessThanOrEqual(limits?.max ?? Number.NaN);
        expect(Date.parse(item.takenAt)).toBeLessThanOrEqual(ANCHOR.getTime());
        expect(Date.parse(item.updatedAt)).toBeLessThanOrEqual(ANCHOR.getTime());
      }
    }
  });

  test("New has no readings", async () => {
    expect(await allReadingsOf(PersonaKey.New)).toEqual([]);
  });

  test("Sparse has a few readings, all within the last two weeks", async () => {
    const items = await allReadingsOf(PersonaKey.Sparse);

    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.length).toBeLessThanOrEqual(10);
    for (const item of items) {
      expect(ANCHOR.getTime() - Date.parse(item.takenAt)).toBeLessThanOrEqual(14 * DAY_MS);
    }
  });

  test("Long history spans about three years with gaps, busy days and edits", async () => {
    const weights = await readingsOf(PersonaKey.LongHistory, "weight");
    const takenAt = weights.map((item) => Date.parse(item.takenAt));
    const oldest = Math.min(...takenAt);
    const timeZone = timeZoneOf(PersonaKey.LongHistory) ?? "";
    const perDay = Map.groupBy(weights, (item) => plainDateIn(new Date(item.takenAt), timeZone));
    const longestGap = Math.max(...takenAt.slice(1).map((time, index) => takenAt[index]! - time));

    expect(ANCHOR.getTime() - oldest).toBeGreaterThan(2.8 * 365 * DAY_MS);
    expect(ANCHOR.getTime() - oldest).toBeLessThan(3.2 * 365 * DAY_MS);
    expect(Math.max(...[...perDay.values()].map((day) => day.length))).toBeGreaterThanOrEqual(2);
    expect(longestGap).toBeGreaterThan(14 * DAY_MS);
    expect(weights.some((item) => item.version > 1)).toBe(true);
  });

  test("Long history has readings of every recordable measurement, height once", async () => {
    // Height is taken once, body fat and waist for three years, the rest for the last six months.
    const fewest = new Map([
      ["height", 1],
      ["body-fat", 51],
      ["waist", 21],
    ]);
    const counts = await Promise.all(
      MEASUREMENTS.map(async (measurement) => ({
        measurement,
        count: (await readingsOf(PersonaKey.LongHistory, measurement)).length,
      })),
    );

    for (const { measurement, count } of counts) {
      expect({ measurement, enough: count >= (fewest.get(measurement) ?? 5) }).toEqual({
        measurement,
        enough: true,
      });
    }
  });

  test("Long history's edits and deletions are in history, stamped by the seed", async () => {
    const { rows } = await ctx.db.execute(
      `SELECT h.op, h.principal_kind, count(*)::int AS n
         FROM mod_biometrics.reading_history h JOIN mod_biometrics.reading r ON r.id = h.entity_id
        WHERE r.user_id = '${personaUserId(PersonaKey.LongHistory)}'
        GROUP BY h.op, h.principal_kind ORDER BY h.op`,
    );
    const listed = (await allReadingsOf(PersonaKey.LongHistory)).length;
    const deleted = await ctx.db.execute(
      `SELECT count(*)::int AS n FROM mod_biometrics.reading
        WHERE user_id = '${personaUserId(PersonaKey.LongHistory)}' AND deleted_at IS NOT NULL`,
    );
    const deletedCount = z.object({ n: z.number() }).parse(deleted.rows[0]).n;

    expect(deletedCount).toBeGreaterThan(0);
    expect(rows).toEqual([
      { op: "insert", principal_kind: "seed", n: listed + deletedCount },
      { op: "update", principal_kind: "seed", n: expect.any(Number) },
    ]);
    expect(z.object({ n: z.number() }).parse(rows[1]).n).toBeGreaterThan(deletedCount);
  });

  test("Imperial far-TZ entered its readings in pounds, inches and °F", async () => {
    const { rows } = await ctx.db.execute(
      `SELECT DISTINCT measurement_id, entered_unit FROM mod_biometrics.reading
        WHERE user_id = '${personaUserId(PersonaKey.ImperialFarTz)}' ORDER BY measurement_id`,
    );

    expect(rows).toEqual([
      { measurement_id: "body-fat", entered_unit: "percent" },
      { measurement_id: "body-temperature", entered_unit: "fahrenheit" },
      { measurement_id: "chest", entered_unit: "in" },
      { measurement_id: "height", entered_unit: "in" },
      { measurement_id: "hips", entered_unit: "in" },
      { measurement_id: "waist", entered_unit: "in" },
      { measurement_id: "weight", entered_unit: "lb" },
    ]);
  });

  test("Edge has values at every limit, day-boundary readings and full-length notes", async () => {
    const items = await allReadingsOf(PersonaKey.Edge);
    const timeZone = timeZoneOf(PersonaKey.Edge) ?? "";
    const valuesOf = (measurement: string) =>
      items.filter((item) => item.measurement === measurement).map((item) => item.value.value);

    for (const measurement of MEASUREMENTS) {
      expect(valuesOf(measurement)).toContain(LIMITS.get(measurement)?.min);
      expect(valuesOf(measurement)).toContain(LIMITS.get(measurement)?.max);
    }
    const local = items.map((item) => {
      const instant = new Date(item.takenAt);
      return { time: plainTimeIn(instant, timeZone), ms: instant.getTime() };
    });
    // Exactly local midnight, and the last millisecond of a local day.
    expect(local.some(({ time, ms }) => time === "00:00" && ms % 60_000 === 0)).toBe(true);
    expect(local.some(({ time, ms }) => time === "23:59" && ms % 60_000 === 59_999)).toBe(true);
    expect(items.some((item) => item.note !== null && Array.from(item.note).length === 500)).toBe(
      true,
    );
  });

  test("skips personas whose users already exist, leaving their data as it was", async () => {
    const before = await allReadingsOf(PersonaKey.LongHistory);
    const versionsBefore = await biometricsVersions();

    const report = await seedPersonas(ctx.db, { anchor: ANCHOR });

    expect(report).toMatchObject({ created: [], skipped: ALL_KEYS });
    expect(await allReadingsOf(PersonaKey.LongHistory)).toEqual(before);
    expect(await biometricsVersions()).toEqual(versionsBefore);
  });

  test("writes as the seed principal with fresh invocation and correlation ids", async () => {
    const { db } = await createTestDatabase();
    await migrateModules(db, serverModules);
    const ids = sequentialIds(ctx.clock);

    const report = await seedPersonas(db, { anchor: ANCHOR, ids, personas: [PersonaKey.New] });

    expect(report.tracing).toEqual({
      principal: { kind: "seed", id: "dev-seed" },
      invocationId: "019ca8bb-b5c0-7000-8000-000000000001",
      correlationId: "019ca8bb-b5c0-7000-8000-000000000002",
    });
  });

  test("seeds only the personas asked for", async () => {
    const { db } = await createTestDatabase();
    await migrateModules(db, serverModules);

    const report = await seedPersonas(db, { anchor: ANCHOR, personas: [PersonaKey.Edge] });

    expect(report).toMatchObject({ created: ["edge"], skipped: [] });
  });

  // Migrates and fully seeds two fresh databases, so it is given longer than a unit of work.
  test("is deterministic for an anchor: two fresh databases get identical rows", async () => {
    const [first, second] = [await createTestDatabase(), await createTestDatabase()];
    for (const { db } of [first, second]) {
      await migrateModules(db, serverModules);
      await seedPersonas(db, { anchor: ANCHOR });
    }

    // Read raw: the rows themselves, timestamps and history included, are what must match.
    // History ids are a sequence, so only the order they give is compared. Measurement definitions
    // are made on migrate, not seeded, so readings are compared by their definition's measurement.
    const rows = async (db: typeof first.db) => ({
      users: (await db.execute("SELECT * FROM core.user ORDER BY id")).rows,
      administratorGrants: (
        await db.execute("SELECT * FROM core.administrator_grant ORDER BY user_id")
      ).rows,
      recordings: (await db.execute("SELECT * FROM mod_biometrics.recording ORDER BY id")).rows,
      readings: (
        await db.execute(
          `SELECT r.*, NULL AS definition_id, d.measurement_id AS definition_measurement
             FROM mod_biometrics.reading r
             JOIN mod_biometrics.measurement_definition d ON d.id = r.definition_id ORDER BY r.id`,
        )
      ).rows,
      history: (
        await db.execute(
          `SELECT entity_id, op, snapshot - 'definition_id' AS snapshot, changed_at,
                  principal_kind, principal_id
             FROM mod_biometrics.reading_history ORDER BY history_id`,
        )
      ).rows,
      recordingHistory: (
        await db.execute(
          `SELECT entity_id, op, snapshot, changed_at, principal_kind, principal_id
             FROM mod_biometrics.recording_history ORDER BY history_id`,
        )
      ).rows,
      goals: (await db.execute("SELECT * FROM mod_goals.goal ORDER BY id")).rows,
      exercises: (await db.execute("SELECT * FROM mod_training.exercise ORDER BY id")).rows,
      versions: (await db.execute("SELECT * FROM sys_content.version ORDER BY id")).rows,
      customizations: (await db.execute("SELECT * FROM sys_content.customization ORDER BY id"))
        .rows,
      liveVersions: (await db.execute("SELECT * FROM sys_content.live_version ORDER BY id")).rows,
      goalHistory: (
        await db.execute(
          `SELECT entity_id, op, snapshot, changed_at, principal_kind, principal_id
             FROM mod_goals.goal_history ORDER BY history_id`,
        )
      ).rows,
    });

    const firstRows = await rows(first.db);
    expect(firstRows.users).toHaveLength(6);
    expect(firstRows.administratorGrants).toHaveLength(1);
    expect(firstRows.readings.length).toBeGreaterThan(500);
    expect(firstRows.goals.length).toBeGreaterThan(0);
    expect(firstRows.goalHistory.length).toBeGreaterThan(firstRows.goals.length);
    expect(firstRows.versions).toHaveLength(4);
    expect(firstRows.liveVersions).toHaveLength(1);
    // The dev library's 11 system exercises and the long-history persona's own.
    expect(firstRows.exercises).toHaveLength(12);
    expect(await rows(second.db)).toEqual(firstRows);
  }, 30_000);

  test("a different anchor moves every reading with it", async () => {
    const { db } = await createTestDatabase();
    await migrateModules(db, serverModules);
    const later = new Date(ANCHOR.getTime() + 30 * DAY_MS);
    await seedPersonas(db, { anchor: later, personas: [PersonaKey.Sparse] });

    const { rows } = await db.execute(
      "SELECT max(taken_at) AS latest FROM mod_biometrics.recording",
    );
    const latest = z.object({ latest: z.coerce.date() }).parse(rows[0]).latest;

    expect(latest.getTime()).toBeGreaterThan(ANCHOR.getTime());
    expect(latest.getTime()).toBeLessThanOrEqual(later.getTime());
  });
});

describe("personaUserId", () => {
  test("is the UUIDv5 of the persona key, stable across runs", () => {
    expect(personaUserId(PersonaKey.New)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(new Set(ALL_KEYS.map(personaUserId)).size).toBe(6);
  });
});
