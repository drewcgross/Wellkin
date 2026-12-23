import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq, sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import type { Baseline, BaselineExercise } from "../baseline/baseline.ts";
import { BASELINE } from "../baseline/catalogue.ts";
import { importBaseline } from "./import-baseline.ts";
import { exercise } from "./schema.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const user = await ctx.createUser();

const ROW: BaselineExercise = {
  key: "ring-push-up",
  name: "Ring push-up",
  alternateNames: ["Ring press-up"],
  description: "A push-up with each hand on a gymnastic ring.",
  instructions: [
    "Start in a straight-arm plank on the rings.",
    "Lower your chest.",
    "Press back up.",
  ],
  activity: "strength",
  family: "ring-work",
  muscleGroups: { primary: ["chest", "triceps"], secondary: ["shoulders"] },
  equipment: { kind: "none" },
  performanceFields: ["repetitions", "reps-in-reserve"],
  laterality: "bilateral",
  loadBasis: null,
  distanceScale: null,
};

const BATCH: Baseline = {
  activityCategories: [{ key: "strength", name: "Strength" }],
  families: [{ key: "ring-work", name: "Ring work" }],
  equipment: [
    { key: "gymnastic-rings", name: "Gymnastic rings" },
    { key: "ceiling-mount", name: "Ceiling mount" },
  ],
  exercises: [
    ROW,
    {
      ...ROW,
      key: "ring-row",
      name: "Ring row",
      alternateNames: [],
      description: null,
      family: null,
      equipment: { kind: "needs", needs: [["gymnastic-rings"], ["ceiling-mount"]] },
      performanceFields: ["repetitions", "assistance"],
    },
  ],
};

/** A later batch: this file's batch and one exercise more. */
const LATER: Baseline = {
  ...BATCH,
  exercises: [...BATCH.exercises, { ...ROW, key: "ring-fly", name: "Ring fly" }],
};

const list = async () => {
  const result = await ctx.dispatcher.invoke(
    "modules.training.listExercises",
    {},
    ctx.as.user(user.id),
  );
  if (!result.ok) throw new Error(result.error.message);
  return z
    .object({ items: z.array(z.looseObject({ id: z.string(), name: z.string() })) })
    .parse(result.value);
};
/** Every migrate imports the shipped baseline too, so these leave its exercises out. */
const SHIPPED = new Set(BASELINE.exercises.map(({ name }) => name));
const SHIPPED_KEYS = new Set(BASELINE.exercises.map(({ key }) => key));
const names = async () =>
  (await list()).items.map(({ name }) => name).filter((name) => !SHIPPED.has(name));
const idOf = async (name: string) =>
  (await list()).items.find((item) => item.name === name)?.id ?? "";
const migrate = () => migrateModules(ctx.db, [trainingServer]);

describe("importing the baseline catalogue", () => {
  test("this file's batch shares no catalogue key with the shipped baseline", () => {
    for (const kind of ["families", "equipment", "exercises"] as const) {
      const shipped = new Set(BASELINE[kind].map(({ key }) => key));
      const own = [...BATCH[kind], ...LATER[kind]].map(({ key }) => key);
      expect(own.filter((key) => shipped.has(key))).toEqual([]);
    }
  });

  test("the shipped baseline's families, equipment and exercises are all stored on migrate", async () => {
    for (const [kind, table] of [
      ["families", "family"],
      ["equipment", "equipment"],
      ["exercises", "exercise"],
    ] as const) {
      const { rows } = await ctx.db.execute(
        sql`SELECT catalogue_key FROM mod_training.${sql.identifier(table)} WHERE catalogue_key IS NOT NULL`,
      );
      const stored = new Set(rows.map((row) => String(row.catalogue_key)));
      expect(BASELINE[kind].map(({ key }) => key).filter((key) => !stored.has(key))).toEqual([]);
    }
  });

  test("migrating again stores each shipped item once and changes none of them", async () => {
    const stored = async () =>
      (
        await ctx.db.execute(
          sql`SELECT catalogue_key, to_jsonb(e) - 'id' AS row FROM mod_training.exercise e WHERE catalogue_key IS NOT NULL ORDER BY catalogue_key`,
        )
      ).rows;
    const before = await stored();
    await importBaseline(ctx.db, BASELINE);
    await migrate();
    expect(await stored()).toEqual(before);
    expect(
      before.filter(({ catalogue_key }) => SHIPPED_KEYS.has(String(catalogue_key))),
    ).toHaveLength(BASELINE.exercises.length);
  });

  test("the shipped baseline gives the six activity categories, in order, on migrate", async () => {
    const { rows } = await ctx.db.execute(
      sql`SELECT name, catalogue_key FROM mod_training.activity_category ORDER BY position`,
    );
    expect(rows).toEqual(
      [
        ["Strength", "strength"],
        ["Cardio", "cardio"],
        ["Mobility", "mobility"],
        ["Balance", "balance"],
        ["Sport", "sport"],
        ["Martial arts", "martial-arts"],
      ].map(([name, key]) => ({ name, catalogue_key: key })),
    );
  });

  test("inserts the batch's exercises with their vocabularies, once, however often it runs", async () => {
    await importBaseline(ctx.db, BATCH);
    await importBaseline(ctx.db, BATCH);
    await migrate();

    expect(await names()).toEqual(["Ring push-up", "Ring row"]);
    const band = await ctx.dispatcher.invoke(
      "modules.training.getExercise",
      { id: await idOf("Ring row") },
      ctx.as.user(user.id),
    );
    expect(band).toMatchObject({
      ok: true,
      value: {
        origin: "system",
        activityCategory: { name: "Strength", retired: false },
        family: null,
        equipmentRequirement: {
          kind: "needs",
          needs: [[{ name: "Gymnastic rings" }], [{ name: "Ceiling mount" }]],
        },
        performanceFields: ["repetitions", "assistance"],
      },
    });
  });

  // No capability edits or retires a system exercise yet, so these change the rows in a seed
  // transaction, as an administrator's edit would.
  test("never overwrites an exercise changed since it was imported", async () => {
    await ctx.seed(async (tx) => {
      await tx
        .update(exercise)
        .set({ name: "Ring press-up" })
        .where(eq(exercise.catalogueKey, "ring-push-up"));
    });

    await importBaseline(ctx.db, BATCH);

    expect(await names()).toEqual(["Ring press-up", "Ring row"]);
  });

  test("never brings back a retired or deleted exercise", async () => {
    const now = new Date("2026-02-01T00:00:00Z");
    await ctx.seed(async (tx) => {
      await tx
        .update(exercise)
        .set({ retiredAt: now })
        .where(eq(exercise.catalogueKey, "ring-push-up"));
      await tx
        .update(exercise)
        .set({ deletedAt: now })
        .where(eq(exercise.catalogueKey, "ring-row"));
    });

    await importBaseline(ctx.db, BATCH);

    expect(await names()).toEqual([]);
  });

  test("inserts what a later batch adds beside what is stored", async () => {
    await importBaseline(ctx.db, LATER);

    expect(await names()).toEqual(["Ring fly"]);
  });

  test("fails, importing nothing, when an exercise names a vocabulary item no batch has", async () => {
    await expect(
      importBaseline(ctx.db, {
        ...BATCH,
        exercises: [
          { ...ROW, key: "ring-support-hold", name: "Ring support hold", family: "ring-holds" },
          { ...ROW, key: "ring-dip", name: "Ring dip" },
        ],
      }),
    ).rejects.toThrow(
      "Baseline exercise ring-support-hold names family ring-holds, which the baseline lacks",
    );

    expect(await names()).toEqual(["Ring fly"]);
  });
});
