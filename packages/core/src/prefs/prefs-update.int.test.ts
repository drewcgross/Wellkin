import { describe, expect, test } from "vitest";
import { createTestContext } from "../../testing.ts";

const ctx = await createTestContext();

const imperialAuckland = { unitSystem: "imperial", timeZone: "Pacific/Auckland" } as const;

function post(body: unknown, headers: Record<string, string>) {
  return ctx.app.request("/api/capabilities/core/prefs/update", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("core.prefs.update", () => {
  test("saves the unit system and timezone and bumps the version", async () => {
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
    await ctx.dispatcher.invoke(
      "core.prefs.update",
      { unitSystem: "metric", timeZone: "Europe/London", expectedVersion: 1 },
      as,
    );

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
      value: { unitSystem: "metric", timeZone: "Europe/London", version: 2 },
    });
  });

  test.each([
    ["an unknown unit system", { unitSystem: "stones", timeZone: "UTC" }, "unitSystem"],
    ["a timezone that is not IANA", { unitSystem: "metric", timeZone: "Mars/Olympus" }, "timeZone"],
    ["a UTC offset as the timezone", { unitSystem: "metric", timeZone: "+05:00" }, "timeZone"],
    ["an empty timezone", { unitSystem: "metric", timeZone: "" }, "timeZone"],
  ])("rejects %s as invalid_input on that field", async (_, prefs, field) => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "core.prefs.update",
      { ...prefs, expectedVersion: 1 },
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
