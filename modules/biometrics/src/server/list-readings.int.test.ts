import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST_READINGS = "modules.biometrics.listReadings";

async function log(
  userId: string,
  measurement: string,
  value: number,
  unit: string,
  takenAt: string,
) {
  const id = ctx.ids.next();
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    { id: ctx.ids.next(), takenAt, readings: [{ id, measurement, value: { value, unit } }] },
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return id;
}

async function list(userId: string, input: Record<string, unknown>) {
  return ctx.dispatcher.invoke(LIST_READINGS, input, ctx.as.user(userId));
}

const page = z.object({
  items: z.array(z.object({ id: z.string() })),
  nextCursor: z.string().nullable(),
});

async function pageOf(userId: string, input: Record<string, unknown>) {
  const result = await list(userId, input);
  if (!result.ok) throw new Error(`listReadings failed: ${result.error.code}`);
  return page.parse(result.value);
}

describe("modules.biometrics.listReadings", () => {
  test("lists one measurement's readings of the user, newest taken first", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const older = await log(user.id, "weight", 82, "kg", "2026-02-27T08:00:00.000Z");
    const newer = await log(user.id, "weight", 81.5, "kg", "2026-02-28T08:00:00.000Z");
    await log(user.id, "waist", 90, "cm", "2026-02-28T08:00:00.000Z");
    await log(other.id, "weight", 70, "kg", "2026-02-28T09:00:00.000Z");

    const result = await list(user.id, { measurement: "weight" });

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          { id: newer, takenAt: "2026-02-28T08:00:00.000Z", value: { value: 81.5, unit: "kg" } },
          { id: older, takenAt: "2026-02-27T08:00:00.000Z", value: { value: 82, unit: "kg" } },
        ],
        nextCursor: null,
      },
    });
  });

  test("excludes deleted readings, so the latest is the newest one left", async () => {
    const user = await ctx.createUser();
    const kept = await log(user.id, "weight", 82, "kg", "2026-02-27T08:00:00.000Z");
    const deleted = await log(user.id, "weight", 81, "kg", "2026-02-28T08:00:00.000Z");
    await ctx.dispatcher.invoke(
      "modules.biometrics.deleteReading",
      { id: deleted, expectedVersion: 1 },
      ctx.as.user(user.id),
    );

    const all = await pageOf(user.id, { measurement: "weight" });
    const latest = await pageOf(user.id, { measurement: "weight", limit: 1 });

    expect(all.items.map(({ id }) => id)).toEqual([kept]);
    expect(latest.items.map(({ id }) => id)).toEqual([kept]);
  });

  test("gives the latest reading with limit 1, breaking a tie on time by the newer id", async () => {
    const user = await ctx.createUser();
    await log(user.id, "body-fat", 22, "percent", "2026-02-28T08:00:00.000Z");
    const later = await log(user.id, "body-fat", 21.5, "percent", "2026-02-28T08:00:00.000Z");

    const result = await list(user.id, { measurement: "body-fat", limit: 1 });

    expect(result).toMatchObject({ ok: true, value: { items: [{ id: later }] } });
  });

  test("pages through readings with the cursor, without repeats or gaps", async () => {
    const user = await ctx.createUser();
    const ids = [];
    for (const day of ["24", "25", "26", "27", "28"]) {
      ids.unshift(await log(user.id, "weight", 80, "kg", `2026-02-${day}T08:00:00.000Z`));
    }

    const firstPage = await pageOf(user.id, { measurement: "weight", limit: 2 });
    const secondPage = await pageOf(user.id, {
      measurement: "weight",
      limit: 2,
      cursor: firstPage.nextCursor,
    });
    const third = await list(user.id, {
      measurement: "weight",
      limit: 2,
      cursor: secondPage.nextCursor,
    });

    expect(firstPage.items.map(({ id }) => id)).toEqual(ids.slice(0, 2));
    expect(secondPage.items.map(({ id }) => id)).toEqual(ids.slice(2, 4));
    expect(third).toMatchObject({ ok: true, value: { items: [{ id: ids[4] }], nextCursor: null } });
  });

  test("pages through readings taken at the same instant by id, without repeats or gaps", async () => {
    const user = await ctx.createUser();
    const ids = [];
    for (let count = 0; count < 3; count += 1) {
      ids.unshift(await log(user.id, "waist", 90, "cm", "2026-02-28T08:00:00.000Z"));
    }

    const firstPage = await pageOf(user.id, { measurement: "waist", limit: 2 });
    const secondPage = await pageOf(user.id, {
      measurement: "waist",
      limit: 2,
      cursor: firstPage.nextCursor,
    });

    expect(firstPage.items.map(({ id }) => id)).toEqual(ids.slice(0, 2));
    expect(secondPage).toEqual({
      items: [expect.objectContaining({ id: ids[2] })],
      nextCursor: null,
    });
  });

  test("keeps only readings taken from `from` up to, not including, `to`", async () => {
    const user = await ctx.createUser();
    await log(user.id, "weight", 80, "kg", "2026-02-26T08:00:00.000Z");
    const inside = await log(user.id, "weight", 80, "kg", "2026-02-27T08:00:00.000Z");
    await log(user.id, "weight", 80, "kg", "2026-02-28T08:00:00.000Z");

    const result = await list(user.id, {
      measurement: "weight",
      from: "2026-02-27T08:00:00.000Z",
      to: "2026-02-28T08:00:00.000Z",
    });

    expect(result).toMatchObject({ ok: true, value: { items: [{ id: inside }] } });
  });

  test("silently clamps a limit over the cap of 100", async () => {
    const user = await ctx.createUser();
    // Concurrently: 101 recordings one after another outlast the test timeout in the full run.
    await Promise.all(
      Array.from({ length: 101 }, (_, minute) =>
        log(user.id, "weight", 80, "kg", new Date(Date.UTC(2026, 1, 28, 8, minute)).toISOString()),
      ),
    );

    const firstPage = await pageOf(user.id, { measurement: "weight", limit: 100_000 });
    const rest = await list(user.id, { measurement: "weight", cursor: firstPage.nextCursor });

    expect(firstPage.items).toHaveLength(100);
    expect(rest).toMatchObject({
      ok: true,
      value: { items: [{ takenAt: "2026-02-28T08:00:00.000Z" }], nextCursor: null },
    });
  });

  test.each([
    ["a malformed cursor", { measurement: "weight", cursor: "not-a-cursor" }, ["cursor"]],
    ["an unknown measurement", { measurement: "shoe-size" }, ["measurement"]],
    ["a zero limit", { measurement: "weight", limit: 0 }, ["limit"]],
  ])("rejects %s as invalid_input on that field", async (_, input, path) => {
    const user = await ctx.createUser();

    const result = await list(user.id, input);

    expect(result).toMatchObject({
      ok: false,
      error: { code: "invalid_input", details: { issues: [{ path }] } },
    });
  });

  test("denies an agent principal, even on a user's own data", async () => {
    const user = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_READINGS,
      { measurement: "weight" },
      ctx.as.agent(user.id),
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("forbids a user listing another user's readings", async () => {
    const reader = await ctx.createUser();
    const owner = await ctx.createUser();

    const result = await ctx.dispatcher.invoke(
      LIST_READINGS,
      { measurement: "weight" },
      { principal: { kind: "user", id: reader.id }, subject: { kind: "user", userId: owner.id } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
