import { describe, expect, test } from "vitest";
import { createTestContext } from "../../testing.ts";

const ctx = await createTestContext();

describe("core.prefs.get", () => {
  test("returns the acting user's preferences and version", async () => {
    const user = await ctx.createUser({
      unitSystem: "imperial",
      timeZone: "Pacific/Auckland",
      dateFormat: "day-first",
      timeFormat: "24h",
      firstDayOfWeek: "sunday",
    });

    const result = await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.user(user.id));

    expect(result).toEqual({
      ok: true,
      value: {
        unitSystem: "imperial",
        timeZone: "Pacific/Auckland",
        dateFormat: "day-first",
        timeFormat: "24h",
        firstDayOfWeek: "sunday",
        version: 1,
      },
    });
  });

  test("a user who never chose formats has month-first dates, a 12-hour clock and Monday", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.user(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: { dateFormat: "month-first", timeFormat: "12h", firstDayOfWeek: "monday" },
    });
  });

  test("rejects input it does not declare as invalid_input", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      "core.prefs.get",
      { userId: user.id },
      ctx.as.user(user.id),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ code: "unrecognized_keys" }] } },
    });
  });

  test("forbids a user reading another user's preferences", async () => {
    const reader = await ctx.createUser();
    const owner = await ctx.createUser({ timeZone: "Europe/London" });

    const result = await ctx.dispatcher.invoke(
      "core.prefs.get",
      {},
      { principal: { kind: "user", id: reader.id }, subject: { kind: "user", userId: owner.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("denies an agent principal, even on a user's own data", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.agent(user.id));

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("lets the system principal read any user's preferences", async () => {
    const user = await ctx.createUser({ unitSystem: "metric", timeZone: "Asia/Tokyo" });

    const result = await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.system(user.id));

    expect(result).toMatchObject({
      ok: true,
      value: { unitSystem: "metric", timeZone: "Asia/Tokyo", version: 1 },
    });
  });

  test("returns not_found for a subject user that does not exist", async () => {
    const missing = "019ca8bb-b5c0-7fff-8fff-ffffffffffff";

    const result = await ctx.dispatcher.invoke("core.prefs.get", {}, ctx.as.system(missing));

    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
