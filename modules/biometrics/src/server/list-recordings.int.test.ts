import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// Now is 2026-03-01T09:30:00Z.
const ctx = await createTestContext({ modules: [biometricsServer] });

const LIST_RECORDINGS = "modules.biometrics.listRecordings";

const kg = (value: number) => ({ value, unit: "kg" });
const cm = (value: number) => ({ value, unit: "cm" });

/** Records one recording of `readings`; resolves to its id and its readings' ids. */
async function record(
  userId: string,
  takenAt: string,
  readings: { measurement: string; value: { value: number; unit: string } }[] = [
    { measurement: "weight", value: kg(82) },
  ],
  note?: string,
) {
  const input = {
    id: ctx.ids.next(),
    takenAt,
    note,
    readings: readings.map((entry) => ({ id: ctx.ids.next(), ...entry })),
  };
  const result = await ctx.dispatcher.invoke(
    "modules.biometrics.recordReadings",
    input,
    ctx.as.user(userId),
  );
  if (!result.ok) throw new Error(`recordReadings failed: ${result.error.code}`);
  return { id: input.id, readings: input.readings.map(({ id }) => id) };
}

async function list(userId: string, input: Record<string, unknown> = {}) {
  return ctx.dispatcher.invoke(LIST_RECORDINGS, input, ctx.as.user(userId));
}

const page = z.object({
  items: z.array(z.object({ id: z.string() })),
  nextCursor: z.string().nullable(),
});

async function idsOf(userId: string, input: Record<string, unknown> = {}) {
  const result = await list(userId, input);
  if (!result.ok) throw new Error(`listRecordings failed: ${result.error.code}`);
  const parsed = page.parse(result.value);
  return { ids: parsed.items.map(({ id }) => id), nextCursor: parsed.nextCursor };
}

describe("modules.biometrics.listRecordings", () => {
  test("lists the user's recordings newest collected first, each with its time, note and readings", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    const older = await record(user.id, "2026-02-27T08:00:00.000Z");
    const newer = await record(
      user.id,
      "2026-02-28T08:00:00.000Z",
      [
        { measurement: "weight", value: kg(81.5) },
        { measurement: "waist", value: cm(90) },
      ],
      "Fasted",
    );
    await record(other.id, "2026-02-28T09:00:00.000Z");

    const result = await list(user.id);

    expect(result).toEqual({
      ok: true,
      value: {
        items: [
          expect.objectContaining({
            id: newer.id,
            takenAt: "2026-02-28T08:00:00.000Z",
            note: "Fasted",
            version: 1,
            readings: [
              expect.objectContaining({ measurement: "weight", value: kg(81.5) }),
              expect.objectContaining({ measurement: "waist", value: cm(90) }),
            ],
          }),
          expect.objectContaining({
            id: older.id,
            takenAt: "2026-02-27T08:00:00.000Z",
            note: null,
            readings: [expect.objectContaining({ id: older.readings[0], value: kg(82) })],
          }),
        ],
        nextCursor: null,
      },
    });
  });

  test("orders by collection time, not by when recorded, so a backdated recording sorts below", async () => {
    const user = await ctx.createUser();
    const recent = await record(user.id, "2026-02-28T08:00:00.000Z");
    const backdated = await record(user.id, "2026-02-01T08:00:00.000Z");

    expect((await idsOf(user.id)).ids).toEqual([recent.id, backdated.id]);
  });

  test("shows only live readings, and drops a recording once its last reading is removed", async () => {
    const user = await ctx.createUser();
    const both = await record(user.id, "2026-02-28T08:00:00.000Z", [
      { measurement: "weight", value: kg(82) },
      { measurement: "waist", value: cm(90) },
    ]);
    const single = await record(user.id, "2026-02-27T08:00:00.000Z");
    for (const id of [both.readings[0], single.readings[0]]) {
      const deleted = await ctx.dispatcher.invoke(
        "modules.biometrics.deleteReading",
        { id, expectedVersion: 1 },
        ctx.as.user(user.id),
      );
      if (!deleted.ok) throw new Error(`deleteReading failed: ${deleted.error.code}`);
    }

    const result = await list(user.id);

    expect(result).toMatchObject({
      ok: true,
      value: { items: [{ id: both.id, readings: [{ id: both.readings[1] }] }] },
    });
    expect(result.ok && page.parse(result.value).items).toHaveLength(1);
  });

  test("pages with the cursor, breaking ties on time by id, without repeats or gaps", async () => {
    const user = await ctx.createUser();
    const ids: string[] = [];
    for (const time of ["2026-02-26T08:00", "2026-02-27T08:00", "2026-02-27T08:00"]) {
      ids.unshift((await record(user.id, `${time}:00.000Z`)).id);
    }
    ids.unshift((await record(user.id, "2026-02-28T08:00:00.000Z")).id);

    const first = await idsOf(user.id, { limit: 2 });
    const second = await idsOf(user.id, { limit: 2, cursor: first.nextCursor });

    expect(first.ids).toEqual(ids.slice(0, 2));
    expect(second).toEqual({ ids: ids.slice(2, 4), nextCursor: null });
  });

  test("lists only recordings collected from `from` (inclusive) to `to` (exclusive)", async () => {
    const user = await ctx.createUser();
    await record(user.id, "2026-02-26T08:00:00.000Z");
    const inside = await record(user.id, "2026-02-27T08:00:00.000Z");
    await record(user.id, "2026-02-28T08:00:00.000Z");

    const result = await idsOf(user.id, {
      from: "2026-02-27T08:00:00.000Z",
      to: "2026-02-28T08:00:00.000Z",
    });

    expect(result.ids).toEqual([inside.id]);
  });

  test("lists nothing for a user with no recordings", async () => {
    const user = await ctx.createUser();

    expect(await list(user.id)).toEqual({ ok: true, value: { items: [], nextCursor: null } });
  });
});
