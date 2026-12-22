import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { REFERENCE_LINKS_MAX } from "../reference-links.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
  writeSeedReferenceLinks,
} from "../seed/write-exercises.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const SQUAT_VIDEO = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const PLANK_VIDEO = "https://vimeo.com/76979871";
const base = {
  activity: "strength",
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
} as const;
const exercises = {
  squat: { ...base, id: ctx.ids.next(), ownerId: null, name: "Air squat" },
  mine: { ...base, id: ctx.ids.next(), ownerId: me.id, name: "Deficit push-up" },
  theirs: { ...base, id: ctx.ids.next(), ownerId: someoneElse.id, name: "Archer push-up" },
  gone: { ...base, id: ctx.ids.next(), ownerId: me.id, name: "Kipping pull-up" },
} satisfies Record<string, SeedExercise>;
// A system exercise's links are an administrator's; a link on a site taken off the list stays.
const formCheck = {
  id: ctx.ids.next(),
  exerciseId: exercises.squat.id,
  url: SQUAT_VIDEO,
  label: "Form check",
};
const elsewhere = {
  id: ctx.ids.next(),
  exerciseId: exercises.squat.id,
  url: "https://example.com/squat",
};
const theirLink = { id: ctx.ids.next(), exerciseId: exercises.theirs.id, url: PLANK_VIDEO };
// Added before a new link had to be one video.
const CHANNEL = "https://www.youtube.com/@wellkin";
const myChannel = { id: ctx.ids.next(), exerciseId: exercises.mine.id, url: CHANNEL };

await ctx.seed(async (tx) => {
  await writeSeedExercises(tx, Object.values(exercises), now);
  await writeSeedReferenceLinks(tx, [formCheck, elsewhere, theirLink, myChannel], now);
  await deleteSeedExercise(tx, exercises.gone.id, now);
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const link = z.object({
  id: z.string(),
  url: z.string(),
  label: z.string().nullable(),
  version: z.number(),
});
const links = async (exercise: string, userId = me.id) => {
  const result = await invoke("modules.training.listReferenceLinks", { exercise }, userId);
  if (!result.ok) throw new Error(result.error.message);
  return z.object({ items: z.array(link) }).parse(result.value).items;
};
const add = (exercise: string, url: string, label?: string, id = ctx.ids.next(), userId = me.id) =>
  invoke("modules.training.addReferenceLink", { id, exercise, url, label }, userId);
async function added(exercise: string, url: string, label?: string) {
  const result = await add(exercise, url, label);
  if (!result.ok) throw new Error(result.error.message);
  return link.parse(result.value);
}
/** A private exercise of the user's own with no links yet. */
async function freshExercise(name = "Pike push-up") {
  const id = ctx.ids.next();
  const made = await invoke("modules.training.createExercise", { id, name });
  if (!made.ok) throw new Error(made.error.message);
  return id;
}
const violation = (field: string, rule: string) => ({
  ok: false,
  error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
});
const NOT_FOUND = { ok: false, error: { code: "not_found" } };

describe("reading an exercise's reference links", () => {
  test("lists a system exercise's links in the order added, a site no longer allowed included", async () => {
    expect(await links(exercises.squat.id)).toEqual([
      { id: formCheck.id, url: SQUAT_VIDEO, label: "Form check", version: 1 },
      { id: elsewhere.id, url: "https://example.com/squat", label: null, version: 1 },
    ]);
  });

  test("another user's exercise and a removed one are not found", async () => {
    for (const exercise of [exercises.theirs.id, exercises.gone.id, ctx.ids.next()]) {
      expect(await invoke("modules.training.listReferenceLinks", { exercise })).toMatchObject(
        NOT_FOUND,
      );
    }
    expect(await links(exercises.theirs.id, someoneElse.id)).toHaveLength(1);
  });
});

describe("adding a reference link", () => {
  test("puts an allowed https address on the user's own exercise, label optional", async () => {
    const exercise = await freshExercise();
    const first = await added(exercise, "https://YOUTU.BE/dQw4w9WgXcQ", "  Coach's cues  ");
    const second = await added(exercise, PLANK_VIDEO);
    expect(first).toMatchObject({ url: "https://youtu.be/dQw4w9WgXcQ", label: "Coach's cues" });
    expect(second).toMatchObject({ url: PLANK_VIDEO, label: null });
    expect(await links(exercise)).toEqual([first, second]);
  });

  test("refuses an address that isn't an https link on an allowed site", async () => {
    const exercise = await freshExercise();
    for (const [url, rule] of [
      ["  ", "required"],
      ['<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>', "invalid"],
      ["javascript:alert(1)", "not_https"],
      ["http://vimeo.com/76979871", "not_https"],
      ["https://vimeo.com.example.com/76979871", "not_allowed"],
      ["https://www.youtube.com/live/dQw4w9WgXcQ", "live_stream"],
      [CHANNEL, "not_video"],
      ["https://www.youtube.com/playlist?list=PL123", "not_video"],
      ["https://vimeo.com/channels/staffpicks", "not_video"],
    ] as const) {
      expect(await add(exercise, url)).toMatchObject(violation("url", rule));
    }
    expect(await links(exercise)).toEqual([]);
  });

  test(`takes up to ${REFERENCE_LINKS_MAX} links on one exercise`, async () => {
    const exercise = await freshExercise();
    for (let index = 0; index < REFERENCE_LINKS_MAX; index++) {
      await added(exercise, `${PLANK_VIDEO}${index}`);
    }
    expect(await add(exercise, PLANK_VIDEO)).toMatchObject(violation("exercise", "too_many"));
  });

  test("only on the user's own exercise: a system one or another user's is not theirs to change", async () => {
    for (const exercise of [exercises.squat.id, exercises.theirs.id, exercises.gone.id]) {
      expect(await add(exercise, PLANK_VIDEO)).toMatchObject(NOT_FOUND);
    }
  });

  test("a retry with the same id adds it once; different input or another user's id fails", async () => {
    const exercise = await freshExercise();
    const id = ctx.ids.next();
    expect(await add(exercise, PLANK_VIDEO, "Plank", id)).toMatchObject({
      ok: true,
      meta: { outcome: "created" },
    });
    expect(await add(exercise, PLANK_VIDEO, "Plank", id)).toMatchObject({
      ok: true,
      meta: { outcome: "replayed" },
    });
    expect(await add(exercise, SQUAT_VIDEO, "Plank", id)).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
    expect(await add(exercise, PLANK_VIDEO, undefined, theirLink.id)).toMatchObject(NOT_FOUND);
    expect(await links(exercise)).toHaveLength(1);
  });
});

const edit = (id: string, url: string, label: string | undefined, expectedVersion: number) =>
  invoke("modules.training.editReferenceLink", { id, url, label, expectedVersion });
const remove = (id: string, userId = me.id) =>
  invoke("modules.training.removeReferenceLink", { id }, userId);

describe("changing and removing a reference link", () => {
  test("edits the address and label against the version shown", async () => {
    const exercise = await freshExercise();
    const { id } = await added(exercise, PLANK_VIDEO, "Plank");
    expect(await edit(id, SQUAT_VIDEO, undefined, 1)).toMatchObject({
      ok: true,
      value: { id, url: SQUAT_VIDEO, label: null, version: 2 },
    });
    expect(await edit(id, PLANK_VIDEO, "Stale", 1)).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
    expect(await edit(id, "http://vimeo.com/1", undefined, 2)).toMatchObject(
      violation("url", "not_https"),
    );
    expect(await links(exercise)).toEqual([{ id, url: SQUAT_VIDEO, label: null, version: 2 }]);
  });

  test("keeps a channel link added before, while its label changes, but not as a new address", async () => {
    expect(await links(exercises.mine.id)).toEqual([
      { id: myChannel.id, url: CHANNEL, label: null, version: 1 },
    ]);
    expect(await edit(myChannel.id, CHANNEL, "Wellkin channel", 1)).toMatchObject({
      ok: true,
      value: { url: CHANNEL, label: "Wellkin channel", version: 2 },
    });
    expect(await edit(myChannel.id, "https://vimeo.com/wellkin", undefined, 2)).toMatchObject(
      violation("url", "not_video"),
    );
  });

  test("removes a link, once: removing it again changes nothing", async () => {
    const exercise = await freshExercise();
    const kept = await added(exercise, SQUAT_VIDEO);
    const { id } = await added(exercise, PLANK_VIDEO);
    expect(await remove(id)).toMatchObject({ ok: true, value: { id } });
    expect(await remove(id)).toMatchObject({ ok: true, value: { id } });
    expect(await links(exercise)).toEqual([kept]);
    expect(await edit(id, PLANK_VIDEO, undefined, 2)).toMatchObject(NOT_FOUND);
  });

  test("a system exercise's link or another user's is not the user's to change", async () => {
    for (const { id } of [formCheck, theirLink]) {
      expect(await edit(id, PLANK_VIDEO, undefined, 1)).toMatchObject(NOT_FOUND);
      expect(await remove(id)).toMatchObject(NOT_FOUND);
    }
    expect(await links(exercises.theirs.id, someoneElse.id)).toHaveLength(1);
  });
});
