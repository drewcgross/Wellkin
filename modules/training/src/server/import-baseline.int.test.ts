import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq, sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import type { Baseline, BaselineExercise } from "../baseline/baseline.ts";
import { importBaseline } from "./import-baseline.ts";
import { exercise } from "./schema.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const user = await ctx.createUser();

const ROW: BaselineExercise = {
  key: "push-up",
  name: "Push-up",
  alternateNames: ["Press-up"],
  description: "Lower your chest to the floor and press back up.",
  instructions: ["Start in a straight-arm plank.", "Lower your chest.", "Press back up."],
  activity: "strength",
  family: "push-up",
  muscleGroups: { primary: ["chest", "triceps"], secondary: ["shoulders"] },
  equipment: { kind: "none" },
  performanceFields: ["repetitions", "reps-in-reserve"],
  laterality: "bilateral",
  loadBasis: "total",
  distanceScale: null,
};

const BATCH: Baseline = {
  activityCategories: [{ key: "strength", name: "Strength" }],
  families: [{ key: "push-up", name: "Push-up" }],
  equipment: [
    { key: "pull-up-bar", name: "Pull-up bar" },
    { key: "resistance-band", name: "Resistance band" },
  ],
  exercises: [
    ROW,
    {
      ...ROW,
      key: "band-assisted-pull-up",
      name: "Band-assisted pull-up",
      alternateNames: [],
      description: null,
      family: null,
      equipment: { kind: "needs", needs: [["pull-up-bar"], ["resistance-band"]] },
      performanceFields: ["repetitions", "assistance"],
    },
  ],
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
const names = async () => (await list()).items.map(({ name }) => name);
const idOf = async (name: string) =>
  (await list()).items.find((item) => item.name === name)?.id ?? "";
const migrate = () => migrateModules(ctx.db, [trainingServer]);

describe("importing the baseline catalogue", () => {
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

    expect(await names()).toEqual(["Band-assisted pull-up", "Push-up"]);
    const band = await ctx.dispatcher.invoke(
      "modules.training.getExercise",
      { id: await idOf("Band-assisted pull-up") },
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
          needs: [[{ name: "Pull-up bar" }], [{ name: "Resistance band" }]],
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
        .set({ name: "Press-up" })
        .where(eq(exercise.catalogueKey, "push-up"));
    });

    await importBaseline(ctx.db, BATCH);

    expect(await names()).toEqual(["Band-assisted pull-up", "Press-up"]);
  });

  test("never brings back a retired or deleted exercise", async () => {
    const now = new Date("2026-02-01T00:00:00Z");
    await ctx.seed(async (tx) => {
      await tx.update(exercise).set({ retiredAt: now }).where(eq(exercise.catalogueKey, "push-up"));
      await tx
        .update(exercise)
        .set({ deletedAt: now })
        .where(eq(exercise.catalogueKey, "band-assisted-pull-up"));
    });

    await importBaseline(ctx.db, BATCH);

    expect(await names()).toEqual([]);
  });

  test("inserts what a later batch adds beside what is stored", async () => {
    await importBaseline(ctx.db, {
      ...BATCH,
      exercises: [...BATCH.exercises, { ...ROW, key: "knee-push-up", name: "Knee push-up" }],
    });

    expect(await names()).toEqual(["Knee push-up"]);
  });

  test("fails, importing nothing, when an exercise names a vocabulary item no batch has", async () => {
    await expect(
      importBaseline(ctx.db, {
        ...BATCH,
        exercises: [
          { ...ROW, key: "plank", name: "Plank", family: "planks" },
          { ...ROW, key: "squat", name: "Squat" },
        ],
      }),
    ).rejects.toThrow("Baseline exercise plank names family planks, which the baseline lacks");

    expect(await names()).toEqual(["Knee push-up"]);
  });
});
