import { createTestContext } from "@wellkin/core/testing";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { MAX_REFERENCE_IMAGES } from "../reference-images.ts";
import { imageThumbnailOutput } from "./reference-image-store.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
} from "../seed/write-exercises.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const before = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const plank: SeedExercise = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Plank",
  activity: "strength",
  equipment: { kind: "none" },
  performanceFields: ["hold"],
};
const privatePlank = (name: string, ownerId = me.id): SeedExercise => ({
  ...plank,
  id: ctx.ids.next(),
  ownerId,
  name,
});
const mine = privatePlank("Wall plank");
const theirs = privatePlank("Side plank", someoneElse.id);
const gone = privatePlank("Old plank");
await ctx.seed(async (tx) => {
  await writeSeedExercises(tx, [plank, mine, theirs, gone], before);
  await deleteSeedExercise(tx, gone.id, before);
});
async function freshExercise(name: string) {
  const exercise = privatePlank(name);
  await ctx.seed((tx) => writeSeedExercises(tx, [exercise], before));
  return exercise;
}

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const add = (exercise: string, image: string, userId = me.id, id = ctx.ids.next()) =>
  invoke("modules.training.addExerciseImage", { id, exercise, image }, userId);
const remove = (id: string, userId = me.id) =>
  invoke("modules.training.removeExerciseImage", { id }, userId);
const view = (id: string, userId = me.id) =>
  invoke("modules.training.getExerciseImage", { id }, userId);
async function imagesOf(exercise: string, userId = me.id) {
  const got = await invoke("modules.training.getExercise", { id: exercise }, userId);
  if (!got.ok) throw new Error(`Couldn't read ${exercise}`);
  return z.object({ images: z.array(imageThumbnailOutput) }).parse(got.value).images;
}
async function added(exercise: string, image: string) {
  const made = await add(exercise, image);
  if (!made.ok) throw new Error(`Couldn't add an image to ${exercise}: ${made.error.code}`);
  return imageThumbnailOutput.parse(made.value);
}

const base64 = (bytes: Buffer) => bytes.toString("base64");
const bytesOf = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
const solid = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 60, b: 20 } } });

/** A photo as a phone takes it, 3000×2000 held on its side, with camera details and a place. */
const photo = await solid(3000, 2000)
  .jpeg()
  .withExif({
    IFD0: { Make: "Phone", Artist: "Nova" },
    IFD3: { GPSLatitudeRef: "N", GPSLatitude: "51/1 30/1 0/1" },
  })
  .withMetadata({ orientation: 6 })
  .toBuffer();
const smallPng = base64(await solid(400, 300).png().toBuffer());
const gif = await solid(20, 20).gif().toBuffer();
const tiff = await solid(20, 20).tiff().toBuffer();

describe("adding a reference image", () => {
  test("stores it as WebP, upright, at most 1600 px, with no metadata", async () => {
    const source = await sharp(photo).metadata();
    expect(source.orientation).toBe(6);
    expect(source.exif?.toString("latin1")).toContain("Nova");

    const image = await added(mine.id, base64(photo));

    const full = await view(image.id);
    expect(full).toMatchObject({ ok: true, value: { id: image.id, width: 1067, height: 1600 } });
    const stored = await sharp(
      bytesOf(full.ok ? z.object({ image: z.string() }).parse(full.value).image : ""),
    ).metadata();
    expect(stored).toMatchObject({ format: "webp", width: 1067, height: 1600 });
    expect(stored.exif).toBeUndefined();
    expect(stored.xmp).toBeUndefined();
    expect(stored.icc).toBeUndefined();
    expect(stored.orientation).toBeUndefined();
    const thumbnail = await sharp(bytesOf(image.thumbnail)).metadata();
    expect(thumbnail).toMatchObject({ format: "webp", width: 213, height: 320 });
    expect(thumbnail.exif).toBeUndefined();
    await remove(image.id);
  });

  test("never enlarges a small image", async () => {
    const image = await added(mine.id, smallPng);

    expect(await view(image.id)).toMatchObject({ ok: true, value: { width: 400, height: 300 } });
    await remove(image.id);
  });

  test("the exercise's page lists its thumbnails in the order they were added", async () => {
    const exercise = await freshExercise("Low plank");
    expect(await imagesOf(exercise.id)).toEqual([]);

    const first = await added(exercise.id, smallPng);
    const second = await added(exercise.id, base64(await solid(50, 50).webp().toBuffer()));

    const images = await imagesOf(exercise.id);
    expect(images.map((image) => image.id)).toEqual([first.id, second.id]);
    expect(images[0]?.thumbnail).toMatch(/^data:image\/webp;base64,/);
  });

  test.each([
    ["text", Buffer.from("Not an image at all")],
    ["a GIF", gif],
    ["a TIFF", tiff],
    ["an SVG", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>')],
  ])("%s is refused as not an image it takes", async (_, bytes) => {
    expect(await add(mine.id, base64(bytes))).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "image", rule: "not_image" }] },
      },
    });
  });

  test("an image of too many pixels is refused", async () => {
    const huge = await solid(8000, 6000).png({ compressionLevel: 9 }).toBuffer();

    expect(await add(mine.id, base64(huge))).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "image", rule: "too_large" }] } },
    });
  });

  test(`image ${MAX_REFERENCE_IMAGES + 1} is refused`, async () => {
    const exercise = await freshExercise("High plank");
    for (let n = 0; n < MAX_REFERENCE_IMAGES; n += 1) await added(exercise.id, smallPng);

    expect(await add(exercise.id, smallPng)).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "image", rule: "too_many" }] } },
    });
    expect(await imagesOf(exercise.id)).toHaveLength(MAX_REFERENCE_IMAGES);
  });

  test("retrying with the same id adds it once", async () => {
    const exercise = await freshExercise("Plank jack");
    const id = ctx.ids.next();

    const first = await add(exercise.id, smallPng, me.id, id);
    const again = await add(exercise.id, smallPng, me.id, id);

    expect(first).toMatchObject({ ok: true, meta: { outcome: "created" } });
    expect(again).toMatchObject({ ok: true, meta: { outcome: "replayed" }, value: { id } });
    expect(await imagesOf(exercise.id)).toHaveLength(1);
  });

  test("only the owner adds images: not to a system, another user's or a deleted exercise", async () => {
    for (const exercise of [plank, theirs, gone]) {
      expect(await add(exercise.id, smallPng)).toMatchObject({
        ok: false,
        error: { code: "not_found" },
      });
    }
  });
});

describe("viewing and removing reference images", () => {
  test("another user can't read, view or remove an image of a private exercise", async () => {
    const image = await added(mine.id, smallPng);

    expect(
      await invoke("modules.training.getExercise", { id: mine.id }, someoneElse.id),
    ).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await view(image.id, someoneElse.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(await remove(image.id, someoneElse.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect((await imagesOf(mine.id)).map((each) => each.id)).toContain(image.id);
    await remove(image.id);
  });

  test("removing deletes it for good; removing it again finds nothing", async () => {
    const image = await added(mine.id, smallPng);

    expect(await remove(image.id)).toEqual({ ok: true, value: { id: image.id } });

    expect((await imagesOf(mine.id)).map((each) => each.id)).not.toContain(image.id);
    expect(await view(image.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await remove(image.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("retiring an exercise keeps its images", async () => {
    const exercise = await freshExercise("Plank walk");
    const image = await added(exercise.id, smallPng);

    await invoke("modules.training.retireExercise", { id: exercise.id, expectedVersion: 1 });

    expect((await imagesOf(exercise.id)).map((each) => each.id)).toEqual([image.id]);
    expect(await view(image.id)).toMatchObject({ ok: true });
  });

  test("an image of a deleted exercise goes with it", async () => {
    const exercise = await freshExercise("Plank reach");
    const image = await added(exercise.id, smallPng);

    await ctx.seed((tx) => deleteSeedExercise(tx, exercise.id, before));

    expect(await view(image.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await remove(image.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

/** Adds `image` to my exercise over HTTP. */
const send = (image: string) =>
  ctx.app.request("/api/capabilities/modules/training/addExerciseImage", {
    method: "POST",
    headers: { "content-type": "application/json", "x-wellkin-dev-user": me.id },
    body: JSON.stringify({ id: ctx.ids.next(), exercise: mine.id, image }),
  });

describe("the upload over HTTP", () => {
  test("takes a body over the default limit, up to the upload limit", async () => {
    // Stored without compression: over 2 MB.
    const noisy = await solid(900, 800).png({ compressionLevel: 0 }).toBuffer();
    expect(noisy.length).toBeGreaterThan(1024 * 1024);

    const fits = await send(base64(noisy));
    const over = await send("A".repeat(4 * 1024 * 1024));

    expect(fits.status).toBe(201);
    expect(over.status).toBe(413);
    const made = z.object({ value: z.object({ id: z.string() }) }).parse(await fits.json());
    await remove(made.value.id);
  });
});
