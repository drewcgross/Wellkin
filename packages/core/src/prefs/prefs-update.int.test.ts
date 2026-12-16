import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createTestContext } from "../../testing.ts";

const ctx = await createTestContext();

const imperialAuckland = {
  unitSystem: "imperial",
  timeZone: "Pacific/Auckland",
  dateFormat: "day-first",
  timeFormat: "24h",
  firstDayOfWeek: "sunday",
} as const;
const metricLondon = {
  unitSystem: "metric",
  timeZone: "Europe/London",
  dateFormat: "iso",
  timeFormat: "12h",
  firstDayOfWeek: "saturday",
} as const;

function post(body: unknown, headers: Record<string, string>) {
  return ctx.app.request("/api/capabilities/core/prefs/update", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("core.prefs.update", () => {
  test("saves every preference and bumps the version", async () => {
    const user = await ctx.createUser({ unitSystem: "metric", timeZone: "UTC" });
    const as = ctx.as.user(user.id);

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 1 },
      as,
    );

    expect(result).toEqual({ ok: true, value: { ...imperialAuckland, version: 2 } });
    expect(await ctx.dispatcher.invoke("core.prefs.get", {}, as)).toEqual({
      ok: true,
      value: { ...imperialAuckland, version: 2 },
    });
  });

  test("returns conflict for a stale expectedVersion and leaves the prefs unchanged", async () => {
    const user = await ctx.createUser({ unitSystem: "metric", timeZone: "UTC" });
    const as = ctx.as.user(user.id);
    await ctx.dispatcher.invoke("core.prefs.update", { ...metricLondon, expectedVersion: 1 }, as);

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 1 },
      as,
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "conflict", details: { currentVersion: 2 } },
    });
    expect(await ctx.dispatcher.invoke("core.prefs.get", {}, as)).toEqual({
      ok: true,
      value: { ...metricLondon, version: 2 },
    });
  });

  test.each([
    ["an unknown unit system", { unitSystem: "stones" }, "unitSystem"],
    ["a timezone that is not IANA", { timeZone: "Mars/Olympus" }, "timeZone"],
    ["a UTC offset as the timezone", { timeZone: "+05:00" }, "timeZone"],
    ["an empty timezone", { timeZone: "" }, "timeZone"],
    ["an unknown date format", { dateFormat: "year-first" }, "dateFormat"],
    ["an unknown time format", { timeFormat: "36h" }, "timeFormat"],
    ["a day that is not a weekday name", { firstDayOfWeek: "Mon" }, "firstDayOfWeek"],
  ])("rejects %s as invalid_input on that field", async (_, change, field) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...metricLondon, ...change, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path: [field] }] } },
    });
  });

  test.each([
    ["a missing expectedVersion", { ...imperialAuckland }],
    ["a zero expectedVersion", { ...imperialAuckland, expectedVersion: 0 }],
    ["a user id in the input", { ...imperialAuckland, expectedVersion: 1, userId: "x" }],
  ])("rejects %s as invalid_input", async (_, input) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.prefs.update", input, ctx.as.user(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test.each([
    ["the date format", "dateFormat"],
    ["the time format", "timeFormat"],
    ["the first day of week", "firstDayOfWeek"],
  ])("rejects an update missing %s as invalid_input", async (_, field) => {
    const user = await ctx.createUser();
    const without = Object.fromEntries(
      Object.entries(metricLondon).filter(([key]) => key !== field),
    );

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...without, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path: [field] }] } },
    });
  });

  // History has no read capability, so this reads the history table directly: it is the
  // pattern's only observable outcome.
  test("records each change in the user's history with the principal who made it", async () => {
    const user = await ctx.createUser();

    await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 1 },
      { ...ctx.as.user(user.id), correlationId: "prefs-1" },
    );

    const history = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id, correlation_id,
             snapshot ->> 'date_format' AS date_format, snapshot ->> 'version' AS version
      FROM core.user_history WHERE entity_id = ${user.id} ORDER BY history_id
    `);
    expect(history.rows).toEqual([
      {
        op: "insert",
        principal_kind: "seed",
        principal_id: expect.any(String),
        correlation_id: expect.any(String),
        date_format: "month-first",
        version: "1",
      },
      {
        op: "update",
        principal_kind: "user",
        principal_id: user.id,
        correlation_id: "prefs-1",
        date_format: "day-first",
        version: "2",
      },
    ]);
  });

  test("a stale update adds nothing to the user's history", async () => {
    const user = await ctx.createUser();

    await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 5 },
      ctx.as.user(user.id),
    );

    const history = await ctx.db.execute(sql`
      SELECT op FROM core.user_history WHERE entity_id = ${user.id}
    `);
    expect(history.rows).toEqual([{ op: "insert" }]);
  });

  test("forbids a user changing another user's preferences", async () => {
    const actor = await ctx.createUser();
    const owner = await ctx.createUser({ timeZone: "Europe/London" });
    const asOwner = ctx.as.user(owner.id);

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 1 },
      { principal: { kind: "user", id: actor.id }, subject: { kind: "user", userId: owner.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await ctx.dispatcher.invoke("core.prefs.get", {}, asOwner)).toMatchObject({
      value: { timeZone: "Europe/London", version: 1 },
    });
  });

  test("denies an agent principal, even on a user's own preferences", async () => {
    const user = await ctx.createUser({ timeZone: "UTC" });

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 1 },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.user(user.id))).toMatchObject({
      value: { timeZone: "UTC", version: 1 },
    });
  });

  test("returns not_found for a subject user that does not exist", async () => {
    const missing = "019ca8bb-b5c0-7fff-8fff-ffffffffffff";

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...imperialAuckland, expectedVersion: 1 },
      ctx.as.system(missing),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("over HTTP, a stale version answers 409 and no dev user answers 401", async () => {
    const user = await ctx.createUser();
    const devUser = { "x-wellkin-dev-user": user.id };

    const stale = await post({ ...imperialAuckland, expectedVersion: 7 }, devUser);
    const anonymous = await post({ ...imperialAuckland, expectedVersion: 1 }, {});

    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(anonymous.status).toBe(401);
    expect(await anonymous.json()).toMatchObject({ ok: false, error: { code: "unauthenticated" } });
  });
});
