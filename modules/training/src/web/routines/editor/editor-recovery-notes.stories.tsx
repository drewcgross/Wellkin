import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { NOTE_MAX } from "../../../routine/routine-document.ts";
import { minutes, reps, seconds } from "../../../seed/routine-steps.ts";
import { DESKTOP, FRAME, PHONE, SMALL_PHONE, type Canvas } from "../routines-page.fixtures.tsx";
import { build, routineOf } from "../story-routine.fixtures.ts";
import { SUPERSET } from "./editor-routines.fixtures.ts";
import {
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
} from "./routine-editor.fixtures.tsx";
import { EX, usedExercise } from "./story-library.fixtures.ts";

// A note on a recovery: between sets, after one of them and between a series' rounds.

const saves = newSaves();

const WALK = "Walk around, and keep the arms loose.";
const noted = (time: ReturnType<typeof minutes>) => ({ time, note: WALK });

/** A note on each recovery there can be. */
const NOTED = routineOf(usedExercise, {
  name: "Recovery noted",
  steps: [
    {
      ...build.exercise(EX.pushUp.id, 3, { repetitions: reps(12) }),
      recovery: noted(minutes(1)),
    },
    build.exerciseBySet(EX.backSquat.id, [
      { ...build.set({ repetitions: reps(8) }, { warmUp: true }), recovery: noted(minutes(2)) },
      { ...build.set({ repetitions: reps(5) }, { note: "Slowly." }), recovery: noted(minutes(3)) },
      build.set({ repetitions: reps(3) }),
    ]),
    {
      ...build.series(3, [build.member(EX.plank.id, { hold: seconds(30) })]),
      recovery: noted(seconds(90)),
    },
  ],
});

const PLAIN = routineOf(usedExercise, {
  name: "Leg day",
  steps: [
    build.exercise(EX.pushUp.id, 3, { repetitions: reps(12) }, { recovery: minutes(1) }),
    build.exercise(EX.plank.id, 1, { hold: seconds(30) }),
    build.series(3, [build.member(EX.plank.id, { hold: seconds(30) })]),
  ],
});

const meta = preview.meta({
  title: "Training/Routine editor/Recovery notes",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: PLAIN },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([PLAIN, NOTED, SUPERSET], { saves }));
  },
});

const ADD = "Add a recovery note";

/** What the menu `trigger` opens offers. */
const offeredIn = async (trigger: HTMLElement) => {
  await userEvent.click(trigger);
  const items = await within(document.body).findAllByRole("menuitem");
  const names = items.map((item) => item.textContent);
  await userEvent.keyboard("{Escape}");
  return names;
};

/** Writes in the note asked for, which has focus as it opens. */
const write = async (note: HTMLElement, text: string) => {
  await waitFor(() => expect(note).toHaveFocus());
  await userEvent.type(note, text);
};

// Added from the step's menu, which then has it no more, and emptied it is gone with the field kept.
export const BetweenSets = meta.story({
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, /Push-up/);
    const menu = card.getByRole("button", { name: "Actions for Push-up" });
    await chooseIn(menu, ADD);
    const note = await card.findByRole("textbox", { name: "Recovery note" });
    await write(note, "Walk.");
    await expect(await offeredIn(menu)).not.toContain(ADD);
    await save(canvas);
    await expect(saves.last().steps[0]).toMatchObject({
      recovery: { time: minutes(1), note: "Walk." },
    });
    await userEvent.clear(note);
    await expect(note).toBeVisible();
    await save(canvas);
    await expect(saves.last().steps[0]).toMatchObject({
      recovery: { time: minutes(1), note: null },
    });
  },
});

// One set has no recovery after it, so there is nothing to note.
export const NotOnOneSet = meta.story({
  play: async ({ canvas }) => {
    const menu = (await cardOf(canvas, /2 Plank/)).getByRole("button", {
      name: "Actions for Plank",
    });
    await expect(await offeredIn(menu)).not.toContain(ADD);
  },
});

const afterASet = async (canvas: Canvas) => {
  const card = await cardOf(canvas, /Barbell back squat/);
  await userEvent.click(card.getByRole("button", { name: "Edit sets" }));
  await chooseIn(card.getByRole("button", { name: "Actions for set 1" }), ADD);
  await write(
    await card.findByRole("textbox", { name: "Note on the recovery after set 1" }),
    "Walk.",
  );
  const last = card.getByRole("button", { name: "Actions for set 3" });
  await expect(await offeredIn(last)).not.toContain(ADD);
  await save(canvas);
  await expect(saves.last().steps[3]).toMatchObject({
    sets: [
      { recovery: { note: null } },
      { recovery: { note: null } },
      { recovery: { time: minutes(2, 3), note: "Walk." } },
      { recovery: { note: null } },
      { recovery: null },
    ],
  });
};

export const AfterASet = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => afterASet(canvas),
});

export const AfterASetOnAPhone = meta.story({
  args: { at: SUPERSET },
  globals: PHONE,
  play: async ({ canvas }) => afterASet(canvas),
});

// A series with no recovery yet gets its field too, as the note is about it.
export const BetweenRounds = meta.story({
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, /3 Circuit|3 Series|3 Interval/);
    const menu = card.getByRole("button", { name: "Actions for series 3" });
    await chooseIn(menu, ADD);
    const note = await card.findByRole("textbox", { name: "Recovery note" });
    await write(note, "Shake it out.");
    await expect(card.getByRole("textbox", { name: "Recovery between rounds" })).toBeVisible();
    await expect(await offeredIn(menu)).not.toContain(ADD);
    await save(canvas);
    await expect(saves.last().steps[2]).toMatchObject({
      recovery: { time: null, note: "Shake it out." },
    });
    await userEvent.clear(note);
    await save(canvas);
    await expect(saves.last().steps[2]).toMatchObject({ recovery: null });
  },
});

// One too long says so, is listed, and stops the save, wherever it is.
export const TooLong = meta.story({
  args: { at: NOTED },
  play: async ({ canvas }) => {
    const squat = await cardOf(canvas, /Barbell back squat/);
    // Closed, the step counts it among its notes.
    await expect(squat.getByText("3 notes")).toBeVisible();
    await userEvent.click(squat.getByRole("button", { name: "Edit sets" }));
    for (const [at, field, step] of [
      [/Push-up/, "Recovery note", "Push-up"],
      [/Barbell back squat/, "Note on the recovery after warm-up 1", "Barbell back squat"],
      [/3 (?:Circuit|Series|Interval)/, "Recovery note", /#3 - /],
    ] as const) {
      const card = await cardOf(canvas, at);
      const note = card.getByRole("textbox", { name: field });
      await expect(note).toHaveValue(WALK);
      await userEvent.clear(note);
      await userEvent.click(note);
      await userEvent.paste("a".repeat(NOTE_MAX + 1));
      await expect(note).toBeInvalid();
      const link = canvas.getByRole("link", {
        name: typeof step === "string" ? `Shorten the recovery note on ${step}` : step,
      });
      if (step === "Barbell back squat") {
        await userEvent.click(squat.getByRole("button", { name: "Done" }));
        await expect(squat.queryByRole("textbox", { name: field })).toBeNull();
      }
      await userEvent.click(link);
      await waitFor(async () =>
        expect((await cardOf(canvas, at)).getByRole("textbox", { name: field })).toHaveFocus(),
      );
      await userEvent.click(canvas.getByRole("button", { name: "Save" }));
      await expect(saves.all).toHaveLength(0);
      await userEvent.clear(card.getByRole("textbox", { name: field }));
    }
    await save(canvas);
  },
});

// With one set there is no recovery to show, so what was kept of it can't stop the save unseen.
export const TooLongForOneSet = meta.story({
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, /Push-up/);
    await chooseIn(card.getByRole("button", { name: "Actions for Push-up" }), ADD);
    const label = { name: "Recovery note" };
    await userEvent.click(await card.findByRole("textbox", label));
    await userEvent.paste("a".repeat(NOTE_MAX + 1));
    const shorten = { name: "Shorten the recovery note on Push-up" };
    await expect(canvas.getByRole("link", shorten)).toBeVisible();
    await retype(card.getByRole("textbox", { name: "Sets" }), "1");
    await expect(card.queryByRole("textbox", label)).toBeNull();
    await expect(canvas.getByText("Ready to use")).toBeVisible();

    // More sets have it again, still to be put right.
    await retype(card.getByRole("textbox", { name: "Sets" }), "2");
    await expect(card.getByRole("textbox", label)).toBeInvalid();
    await expect(canvas.getByRole("link", shorten)).toBeVisible();
    await retype(card.getByRole("textbox", { name: "Sets" }), "1");
    await save(canvas);
    await expect(saves.last().steps[0]).toMatchObject({ sets: [{}], recovery: null });
  },
});

// A series shows its recovery for one round too, so there it can be put right.
export const TooLongForOneRound = meta.story({
  args: { at: NOTED },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, /3 (?:Circuit|Series|Interval)/);
    const note = card.getByRole("textbox", { name: "Recovery note" });
    await userEvent.click(note);
    await userEvent.paste("a".repeat(NOTE_MAX + 1));
    await retype(card.getByRole("textbox", { name: "Rounds" }), "1");
    await expect(note).toBeInvalid();
    canvas.getByRole("button", { name: "Save" }).focus();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(note).toHaveFocus());
    await expect(saves.all).toHaveLength(0);
    await retype(note, "Walk.");
    await save(canvas);
    await expect(saves.last().steps[2]).toMatchObject({
      rounds: 1,
      recovery: { time: seconds(90), note: "Walk." },
    });
  },
});

/** Every note open, with nothing wider than the page. */
const fits = async (canvas: Canvas) => {
  const card = await cardOf(canvas, /Barbell back squat/);
  await userEvent.click(card.getByRole("button", { name: "Edit sets" }));
  await expect(canvas.getAllByRole("textbox", { name: /recovery/iu }).length).toBeGreaterThan(6);
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

export const Noted = meta.story({
  args: { at: NOTED },
  play: async ({ canvas }) => fits(canvas),
});

export const NotedOnAPhone = meta.story({
  args: { at: NOTED },
  globals: PHONE,
  play: async ({ canvas }) => fits(canvas),
});

export const NotedOnANarrowPhone = meta.story({
  args: { at: NOTED },
  globals: SMALL_PHONE,
  play: async ({ canvas }) => fits(canvas),
});
