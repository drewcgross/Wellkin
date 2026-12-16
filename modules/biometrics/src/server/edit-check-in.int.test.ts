import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST = "modules.biometrics.listCheckIns";
const EDIT = "modules.biometrics.editCheckIn";
const RECORD = "modules.biometrics.recordReadings";
const GET_READING = "modules.biometrics.getReading";

const checkIns = z.object({
  items: z.array(z.object({ id: z.string(), members: z.array(z.string()), version: z.number() })),
});

/** A new user and their provided check-ins: daily, weekly, recovery. */
async function userWithCheckIns() {
  const user = await ctx.createUser();
  const result = await ctx.dispatcher.invoke(LIST, {}, ctx.as.user(user.id));
  if (!result.ok) throw new Error(`listCheckIns failed: ${result.error.code}`);
  const [daily, weekly, recovery] = checkIns.parse(result.value).items;
  if (!daily || !weekly || !recovery) throw new Error("Expected three provided check-ins");
  return { user, daily, weekly, recovery };
}

describe("modules.biometrics.editCheckIn", () => {
  test("sets a check-in's members in the given order, replacing the ones it had", async () => {
    const { user, weekly } = await userWithCheckIns();

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id: weekly.id, members: ["waist", "weight"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        id: weekly.id,
        name: null,
        nameKey: "modules.biometrics.checkIn.weekly",
        description: null,
        descriptionKey: "modules.biometrics.checkIn.weekly.description",
        members: ["waist", "weight"],
        version: 2,
      },
    });
  });

  test("renames a check-in, after which it has no provided name", async () => {
    const { user, daily } = await userWithCheckIns();

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, name: "  Mornings ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        name: "Mornings",
        nameKey: null,
        members: ["weight", "resting-heart-rate"],
        version: 2,
      },
    });
  });

  test("lets a measurement be in several check-ins", async () => {
    const { user, daily, recovery } = await userWithCheckIns();

    const result = await ctx.dispatcher.invoke(
      EDIT,
      { id: recovery.id, members: ["weight"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({ ok: true, value: { members: ["weight"] } });
    expect(daily.members).toContain("weight");
  });

  test("rejects members the user cannot record, naming each", async () => {
    const { user, daily } = await userWithCheckIns();

    const result = await ctx.dispatcher.invoke(
      EDIT,
      {
        id: daily.id,
        members: ["weight", "not-a-measurement", "waist", "bmi"],
        expectedVersion: 1,
      },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: {
          violations: [
            { field: "members.1", rule: "not_recordable" },
            { field: "members.3", rule: "not_recordable" },
          ],
        },
      },
    });
  });

  test("rejects a measurement named twice and an edit that changes nothing", async () => {
    const { user, daily } = await userWithCheckIns();

    const repeated = await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, members: ["weight", "weight"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    const empty = await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, expectedVersion: 1 },
      ctx.as.user(user.id),
    );
    const blankName = await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, name: "   ", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    for (const result of [repeated, empty, blankName]) {
      expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    }
  });

  test("fails with conflict against a stale version, changing nothing", async () => {
    const { user, daily } = await userWithCheckIns();
    await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, name: "Mornings", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const stale = await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, name: "Evenings", expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(stale).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
  });

  test("leaves recordings made before it unchanged", async () => {
    const { user, daily } = await userWithCheckIns();
    const readingId = ctx.ids.next();
    await ctx.dispatcher.invoke(
      RECORD,
      {
        id: ctx.ids.next(),
        takenAt: "2026-03-01T07:00:00.000Z",
        note: "Daily",
        readings: [{ id: readingId, measurement: "weight", value: { value: 80, unit: "kg" } }],
      },
      ctx.as.user(user.id),
    );
    const before = await ctx.dispatcher.invoke(
      GET_READING,
      { id: readingId },
      ctx.as.user(user.id),
    );

    await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, members: ["waist"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(
      await ctx.dispatcher.invoke(GET_READING, { id: readingId }, ctx.as.user(user.id)),
    ).toEqual(before);
  });

  test("keeps each change in the check-in's history", async () => {
    const { user, daily } = await userWithCheckIns();
    await ctx.dispatcher.invoke(
      EDIT,
      { id: daily.id, members: ["waist"], expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    // History has no read capability in v1, so this reads the history table directly.
    const history = await ctx.db.execute(sql`
      SELECT op, principal_id, snapshot -> 'members' AS members
      FROM mod_biometrics.check_in_history WHERE entity_id = ${daily.id}
      ORDER BY (snapshot ->> 'version')::int
    `);

    expect(history.rows).toEqual([
      { op: "insert", principal_id: user.id, members: ["weight", "resting-heart-rate"] },
      { op: "update", principal_id: user.id, members: ["waist"] },
    ]);
  });
});
