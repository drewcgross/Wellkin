import { createTestContext } from "@wellkin/core/testing";
import { PersonaKey, personaUserId, seedPersonas } from "@wellkin/dev-seed";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { serverModules } from "./modules.ts";

// Each persona's goals, read back through Goals' own capabilities as that persona's user, so the
// facts derived from the seeded readings are the ones the UI shows.
const ANCHOR = new Date("2026-03-01T09:30:00Z");
const ctx = await createTestContext({ now: ANCHOR, modules: serverModules });
await seedPersonas(ctx.db, { anchor: ANCHOR });

const WEIGHT = "modules.biometrics.weight";
const WAIST = "modules.biometrics.waist";
const BODY_FAT = "modules.biometrics.body-fat";

const goal = z.object({
  id: z.uuidv7(),
  metricId: z.string(),
  direction: z.enum(["at_most", "at_least"]),
  target: z.object({ value: z.number(), unit: z.string() }),
  deadline: z.iso.date().nullable(),
  state: z.enum(["active", "closed"]),
  closingNote: z.string().nullable(),
  closedAt: z.iso.datetime().nullable(),
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  deadlinePassed: z.boolean(),
  progress: z.object({
    available: z.literal(true),
    met: z.boolean(),
    firstMetAt: z.iso.datetime().nullable(),
  }),
});
const page = z.object({ items: z.array(goal), nextCursor: z.null() });
type Goal = z.infer<typeof goal>;

async function goalsOf(key: PersonaKey, state: "active" | "closed"): Promise<Goal[]> {
  const result = await ctx.dispatcher.invoke(
    "modules.goals.listGoals",
    { state },
    ctx.as.user(personaUserId(key)),
  );
  if (!result.ok) throw new Error(`listGoals failed: ${result.error.code}`);
  return page.parse(result.value).items;
}

const summary = ({ metricId, state, progress, deadlinePassed }: Goal) => ({
  metricId,
  state,
  met: progress.met,
  firstMet: progress.firstMetAt !== null,
  deadlinePassed,
});

describe("seeded goals", () => {
  test("New and Sparse have none", async () => {
    for (const key of [PersonaKey.New, PersonaKey.Sparse]) {
      expect(await goalsOf(key, "active")).toEqual([]);
      expect(await goalsOf(key, "closed")).toEqual([]);
    }
  });

  test("Long history has closed and active goals, met and past their deadline", async () => {
    expect((await goalsOf(PersonaKey.LongHistory, "active")).map(summary)).toEqual([
      { metricId: BODY_FAT, state: "active", met: true, firstMet: true, deadlinePassed: false },
      { metricId: WEIGHT, state: "active", met: false, firstMet: false, deadlinePassed: true },
    ]);
    expect((await goalsOf(PersonaKey.LongHistory, "closed")).map(summary)).toEqual([
      { metricId: WAIST, state: "closed", met: false, firstMet: false, deadlinePassed: true },
      { metricId: WEIGHT, state: "closed", met: true, firstMet: true, deadlinePassed: true },
    ]);
  });

  test("Imperial far-TZ's weight target was typed in pounds and is kept in kilograms", async () => {
    const [weight] = await goalsOf(PersonaKey.ImperialFarTz, "active");

    expect(weight?.target.unit).toBe("kg");
    expect(weight?.target.value).toBeCloseTo(175 * 0.45359237, 6);
  });

  test("Edge has goals at the limits, one due today and one closed at the anchor", async () => {
    const [active] = await goalsOf(PersonaKey.Edge, "active");
    const [closed] = await goalsOf(PersonaKey.Edge, "closed");

    expect(active).toMatchObject({ target: { value: 20 }, deadline: "2026-03-01" });
    expect(active?.deadlinePassed).toBe(false);
    expect(closed).toMatchObject({ target: { value: 250 }, closedAt: ANCHOR.toISOString() });
    expect(Array.from(closed?.closingNote ?? "")).toHaveLength(500);
    // Met once (the 250 cm reading), but not by the last reading before closing.
    expect(closed?.progress).toMatchObject({ met: false, firstMetAt: expect.any(String) });
  });

  test("every goal change is in history, stamped by the seed", async () => {
    const { rows } = await ctx.db.execute(
      `SELECT h.op, h.principal_kind, count(*)::int AS n
         FROM mod_goals.goal_history h JOIN mod_goals.goal g ON g.id = h.entity_id
        WHERE g.user_id = '${personaUserId(PersonaKey.LongHistory)}'
        GROUP BY h.op, h.principal_kind ORDER BY h.op`,
    );

    // Four goals; two edits and two closes.
    expect(rows).toEqual([
      { op: "insert", principal_kind: "seed", n: 4 },
      { op: "update", principal_kind: "seed", n: 4 },
    ]);
  });
});
