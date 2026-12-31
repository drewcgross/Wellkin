import { createTestContext } from "@wellkin/core/testing";
import { eq, sql } from "drizzle-orm";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
  writeSeedReferenceLinks,
  writeSeedVocabulary,
} from "../seed/write-exercises.ts";
import { exerciseOutput } from "./exercise-output.ts";
import { imageThumbnailOutput } from "./reference-image-store.ts";
import { exercise, exerciseImage } from "./schema.ts";

// Now is 2026-03-01T09:30:00Z. The system exercise names retired items, and an administrator's
// edit is made in a seed transaction, as there is no administrator's exercise editor yet.
const ctx = await createTestContext({ modules: [trainingServer] });
const before = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const BAND = ctx.ids.next();
const OLD_BAR = ctx.ids.next();
const OLD_FAMILY = ctx.ids.next();
const pullUp = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Band-assisted pull-up",
  alternateNames: ["Assisted chin-up"],
  description: "A pull-up with a band taking some of the weight.",
  instructions: ["Loop the band over the bar.", "Pull until your chin clears the bar."],
  activity: "strength",
  familyId: OLD_FAMILY,
  muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
  equipment: { kind: "needs", needs: [[OLD_BAR], [BAND]] },
  performanceFields: ["repetitions", "load", "assistance", "distance"],
  laterality: "alternating",
  loadBasis: "per_implement",
  distanceScale: "long",
} satisfies SeedExercise;
// The second link's site is no longer allowed: a copy still carries it, as it was.
const pullUpLinks = [
  {
    id: ctx.ids.next(),
    exerciseId: pullUp.id,
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    label: "Band set-up",
  },
  { id: ctx.ids.next(), exerciseId: pullUp.id, url: "https://example.com/pull-up" },
];
const theirs = { ...pullUp, id: ctx.ids.next(), ownerId: someoneElse.id, name: "Archer pull-up" };
const gone = { ...pullUp, id: ctx.ids.next(), name: "Kipping pull-up" };
await ctx.seed(async (tx) => {
  await writeSeedVocabulary(
    tx,
    "equipment",
    [
      { id: BAND, name: "Resistance band" },
      { id: OLD_BAR, name: "Old bar", retiredAt: before },
    ],
    before,
  );
  await writeSeedVocabulary(
    tx,
    "family",
    [{ id: OLD_FAMILY, name: "Old family", retiredAt: before }],
    before,
  );
  await writeSeedExercises(tx, [pullUp, theirs, gone], before);
  await writeSeedReferenceLinks(tx, pullUpLinks, before);
  await deleteSeedExercise(tx, gone.id, before);
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const copy = (source: string, id = ctx.ids.next(), userId = me.id) =>
  invoke("modules.training.copyExercise", { id, source }, userId);
async function copied(source: string) {
  const made = await copy(source);
  if (!made.ok) throw new Error(`Couldn't copy ${source}`);
  return exerciseOutput.parse(made.value);
}
const linksOutput = z.object({
  items: z.array(z.object({ id: z.string(), url: z.string(), label: z.string().nullable() })),
});
const linksOf = async (id: string) => {
  const got = await invoke("modules.training.listReferenceLinks", { exercise: id });
  if (!got.ok) throw new Error(got.error.message);
  return linksOutput.parse(got.value).items;
};
const read = async (id: string) => {
  const got = await invoke("modules.training.getExercise", { id });
  return got.ok ? exerciseOutput.parse(got.value) : got;
};

describe("making a copy of an exercise", () => {
  test("carries every definition field into a new private exercise of the user's", async () => {
    const made = await copy(pullUp.id);
    expect(made).toMatchObject({ ok: true, meta: { outcome: "created" } });
    const theCopy = made.ok ? exerciseOutput.parse(made.value) : null;
    expect(theCopy).toEqual({
      id: expect.any(String),
      name: "Band-assisted pull-up",
      alternateNames: ["Assisted chin-up"],
      description: "A pull-up with a band taking some of the weight.",
      instructions: ["Loop the band over the bar.", "Pull until your chin clears the bar."],
      origin: "private",
      activityCategory: expect.objectContaining({ name: "Strength" }),
      family: { id: OLD_FAMILY, name: "Old family", retired: true },
      muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
      equipmentRequirement: {
        kind: "needs",
        needs: [
          [{ id: OLD_BAR, name: "Old bar", retired: true }],
          [{ id: BAND, name: "Resistance band", retired: false }],
        ],
      },
      performanceFields: ["repetitions", "load", "assistance", "distance"],
      laterality: "alternating",
      loadBasis: "per_implement",
      distanceScale: "long",
      retiredAt: null,
      version: 1,
      createdAt: "2026-03-01T09:30:00.000Z",
      updatedAt: "2026-03-01T09:30:00.000Z",
    });
    expect(theCopy?.id).not.toBe(pullUp.id);
  });

  test("carries the source's reference links, in order, as the copy's own", async () => {
    const mine = await copied(pullUp.id);
    const links = await linksOf(mine.id);
    expect(links).toEqual([
      expect.objectContaining({ url: pullUpLinks[0]?.url, label: "Band set-up" }),
      expect.objectContaining({ url: "https://example.com/pull-up", label: null }),
    ]);
    expect(links.map(({ id }) => id)).not.toContain(pullUpLinks[0]?.id);

    // Removing a link from the copy of a copy leaves the copy's.
    const again = await copied(mine.id);
    const [first] = await linksOf(again.id);
    await invoke("modules.training.removeReferenceLink", { id: first?.id });
    expect(await linksOf(mine.id)).toEqual(links);
    expect(await linksOf(again.id)).toHaveLength(1);
  });

  test("doesn't carry the source's favourite or personal tags", async () => {
    await invoke("modules.training.setFavourite", { exercise: pullUp.id, favourite: true });
    await invoke("modules.training.addPersonalTag", { exercise: pullUp.id, name: "Back day" });
    const mine = await copied(pullUp.id);
    expect(await invoke("modules.training.listFavourites", {})).toEqual({
      ok: true,
      value: { exercises: [pullUp.id], routines: [] },
    });
    expect(await invoke("modules.training.listPersonalTags", {})).toMatchObject({
      ok: true,
      value: { tags: [{ name: "Back day", exercises: [pullUp.id] }] },
    });
    expect(mine.id).not.toBe(pullUp.id);
  });

  test("a copy of the user's own retired exercise is in the library", async () => {
    const mine = await copied(pullUp.id);
    await invoke("modules.training.retireExercise", { id: mine.id, expectedVersion: 1 });
    expect(await copy(mine.id)).toMatchObject({ ok: true, value: { retiredAt: null } });
  });

  test("editing the copy leaves the source alone, and the source's changes leave the copy alone", async () => {
    const mine = await copied(pullUp.id);
    const untouched = await copied(pullUp.id);
    await invoke("modules.training.editExercise", {
      id: mine.id,
      expectedVersion: 1,
      name: "My pull-up",
      equipmentRequirement: { kind: "none" },
    });
    expect(await read(pullUp.id)).toMatchObject({
      name: "Band-assisted pull-up",
      equipmentRequirement: { kind: "needs" },
      version: 1,
    });

    // An administrator edits the system exercise.
    await ctx.seed(async (tx) => {
      await tx
        .update(exercise)
        .set({
          name: "Assisted pull-up",
          instructions: ["Step into the band."],
          version: sql`${exercise.version} + 1`,
        })
        .where(eq(exercise.id, pullUp.id));
    });
    expect(await read(untouched.id)).toMatchObject({
      name: "Band-assisted pull-up",
      instructions: ["Loop the band over the bar.", "Pull until your chin clears the bar."],
      version: 1,
    });
    expect(await read(mine.id)).toMatchObject({ name: "My pull-up", version: 2 });

    // A copy of a copy is as independent of the first.
    const again = await copied(mine.id);
    await invoke("modules.training.editExercise", {
      id: mine.id,
      expectedVersion: 2,
      name: "Pull-up, mine",
    });
    expect(await read(again.id)).toMatchObject({ name: "My pull-up", version: 1 });
  });

  test("a user can't copy an exercise they can't read", async () => {
    for (const source of [theirs.id, gone.id, ctx.ids.next()]) {
      expect(await copy(source)).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });

  test("is idempotent on the copy's id", async () => {
    const id = ctx.ids.next();
    const first = await copy(pullUp.id, id);
    expect(await copy(pullUp.id, id)).toEqual({
      ...first,
      meta: { outcome: "replayed" },
    });
    expect(await copy(theirs.id, id, someoneElse.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });
});

/** A small PNG, its red `r` telling it apart. */
const png = (r: number) =>
  sharp({ create: { width: 40, height: 30, channels: 3, background: { r, g: 0, b: 0 } } })
    .png()
    .toBuffer();
const imagesOf = async (id: string) => {
  const got = await invoke("modules.training.getExercise", { id });
  return got.ok ? z.object({ images: z.array(imageThumbnailOutput) }).parse(got.value).images : [];
};

describe("a copy's reference images", () => {
  test("are copies of the source's, in its order, kept when the source's go", async () => {
    const source = await copied(pullUp.id);
    for (const r of [10, 200]) {
      await invoke("modules.training.addExerciseImage", {
        id: ctx.ids.next(),
        exercise: source.id,
        image: (await png(r)).toString("base64"),
      });
    }
    const sourceImages = await imagesOf(source.id);

    const theCopy = await copied(source.id);
    for (const image of sourceImages) {
      await invoke("modules.training.removeExerciseImage", { id: image.id });
    }

    const copiedImages = await imagesOf(theCopy.id);
    expect(copiedImages.map((image) => image.thumbnail)).toEqual(
      sourceImages.map((image) => image.thumbnail),
    );
    expect(copiedImages.map((image) => image.id)).not.toContain(sourceImages[0]?.id);
    expect(await imagesOf(source.id)).toEqual([]);
  });

  test("a system exercise's images come with its copy, and the copy's owner may remove them", async () => {
    const withImage = { ...pullUp, id: ctx.ids.next(), name: "Commando pull-up" };
    const thumbnail = await sharp(await png(90))
      .webp()
      .toBuffer();
    await ctx.seed(async (tx) => {
      await writeSeedExercises(tx, [withImage], before);
      await tx.insert(exerciseImage).values({
        id: ctx.ids.next(),
        exerciseId: withImage.id,
        image: thumbnail,
        width: 40,
        height: 30,
        thumbnail,
        createdAt: before,
      });
    });

    const theCopy = await copied(withImage.id);
    const [image] = await imagesOf(theCopy.id);

    expect(image).toBeDefined();
    expect(
      await invoke("modules.training.removeExerciseImage", { id: image?.id ?? "" }),
    ).toMatchObject({ ok: true });
    expect(await imagesOf(withImage.id)).toHaveLength(1);
  });
});
