import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { kilograms, meters, minutes, secondsPerKilometer } from "../../../seed/routine-steps.ts";
import { DESKTOP, FRAME, type Canvas, SMALL_PHONE } from "../routines-page.fixtures.tsx";
import { build, routineOf } from "../story-routine.fixtures.ts";
import { HIKE, RUN_ROW_SWIM } from "./editor-routines.fixtures.ts";
import {
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  FIX_ERRORS,
  sees,
} from "./routine-editor.fixtures.tsx";
import { CARDIO_EX, EX, usedExercise } from "./story-library.fixtures.ts";

// Cardio in the routine editor: by distance or duration, with a pace, a value or none of them.

const saves = newSaves();

/** Cardio that states nothing, some with only a duration, and distances that aren't cardio. */
const UNSTATED = routineOf(usedExercise, {
  name: "Nothing stated",
  steps: [
    build.exercise(CARDIO_EX.hike.id, 1),
    build.exercise(CARDIO_EX.mobilityFlow.id, 1),
    build.exercise(CARDIO_EX.weightedCarry.id, 1, { distance: meters(40), load: kilograms(24) }),
    build.exercise(EX.trackRun.id, 1, {
      duration: minutes(9, 90),
      pace: secondsPerKilometer(600, 750),
    }),
    build.exercise(CARDIO_EX.shadowboxing.id, 1),
  ],
});

const meta = preview.meta({
  title: "Training/Routine editor/Cardio",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: RUN_ROW_SWIM },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([RUN_ROW_SWIM, HIKE, UNSTATED], { saves }));
  },
});

/** What the exercise at `index` of the last save states in its first set. */
const savedTargets = (index: number) => {
  const step = saves.last().steps[index];
  if (step?.kind !== "exercise") throw new Error(`Step ${index} isn't an exercise`);
  return step.sets[0]?.targets;
};

/** Focus is on the field called `name` in the card called `card`. */
const focusIsOn = async (canvas: Canvas, card: string, name: string) => {
  const inCard = await cardOf(canvas, card);
  await waitFor(() => expect(inCard.getByRole("textbox", { name })).toHaveFocus());
};

// The choice shows while the value is empty, then goes to the step's menu; the other value goes.
export const GoesByEither = meta.story({
  play: async ({ canvas }) => {
    const run = await cardOf(canvas, "1 Easy run");
    await userEvent.click(run.getByRole("button", { name: "Duration" }));
    await expect(run.getByRole("button", { name: "Duration", pressed: true })).toHaveFocus();
    // Nothing was typed yet, so there is nothing to undo.
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();
    await expect(run.queryByRole("textbox", { name: /^Distance/ })).toBeNull();
    // The pace stays: it goes with either.
    await expect(run.getByRole("textbox", { name: "Pace (min/km)" })).toHaveValue("6:00");
    await retype(run.getByRole("textbox", { name: "Duration" }), "30");
    await expect(run.getByRole("textbox", { name: "Duration" })).toHaveValue("30 min");
    await expect(run.queryByRole("button", { name: "Duration" })).toBeNull();
    await expect(run.getByText(/^Estimated distance: 5(\.0)?.km$/)).toBeVisible();

    await chooseIn(run.getByRole("button", { name: "Actions for Easy run" }), "Go by distance");
    await focusIsOn(canvas, "1 Easy run", "Distance (km)");
    await expect(run.queryByRole("textbox", { name: "Duration" })).toBeNull();
    await expect(run.queryByText(/^Estimated/)).toBeNull();
    // The duration went with the change, so Undo brings it back.
    await expect(canvas.getByText("Target is now distance")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(run.getByRole("textbox", { name: "Duration" })).toHaveValue("30 min");
    await chooseIn(run.getByRole("button", { name: "Actions for Easy run" }), "Go by distance");
    await focusIsOn(canvas, "1 Easy run", "Distance (km)");
    await retype(run.getByRole("textbox", { name: "Distance (km)" }), "5");
    await expect(run.getByText("Estimated duration: 30 min")).toBeVisible();
    await save(canvas);
    await expect(savedTargets(1)).toEqual({
      distance: meters(5000),
      pace: secondsPerKilometer(360),
    });
  },
});

// A pace range gives the smallest and largest result.
export const PaceRange = meta.story({
  play: async ({ canvas }) => {
    const run = await cardOf(canvas, "1 Easy run");
    await retype(run.getByRole("textbox", { name: "Distance (km)" }), "5");
    await retype(run.getByRole("textbox", { name: "Pace (min/km)" }), "6-5:30");
    await expect(run.getByRole("textbox", { name: "Pace (min/km)" })).toHaveValue("5:30–6:00");
    await expect(run.getByText(/^Estimated duration: 27:30\W*–\W*30:00$/)).toBeVisible();
    const row = await cardOf(canvas, "2 Rowing");
    await retype(row.getByRole("textbox", { name: "Pace (min/500 m)" }), "2-2:30");
    await expect(row.getByText(/^Estimated distance: 4(\.0)?\W*–\W*5(\.0)?.km$/)).toBeVisible();
    await save(canvas);
    await expect(savedTargets(2)).toEqual({
      duration: minutes(20),
      pace: secondsPerKilometer(240, 300),
    });
  },
});

// What can't be used stays as typed, whichever way the step goes, and stops the save.
export const Unusable = meta.story({
  play: async ({ canvas }) => {
    const run = await cardOf(canvas, "1 Easy run");
    await retype(run.getByRole("textbox", { name: "Distance (km)" }), "far");
    await retype(run.getByRole("textbox", { name: "Pace (min/km)" }), "1:75");
    await expect(run.getByRole("textbox", { name: "Distance (km)" })).toHaveValue("far");
    await expect(run.getByRole("textbox", { name: "Distance (km)" })).toBeInvalid();
    await expect(run.getByRole("textbox", { name: "Pace (min/km)" })).toBeInvalid();
    await sees(canvas, FIX_ERRORS);
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await focusIsOn(canvas, "1 Easy run", "Distance (km)");
    await expect(saves.all).toHaveLength(0);
    // A value it needs is being fixed, so there is nothing to estimate from.
    await expect(run.queryByText(/^Estimated/)).toBeNull();
    // Going by the other takes the text away with its field.
    await chooseIn(run.getByRole("button", { name: "Actions for Easy run" }), "Go by duration");
    await focusIsOn(canvas, "1 Easy run", "Duration");
    await expect(run.queryByRole("textbox", { name: "Distance (km)" })).toBeNull();
    // A pace too slow to be one says how slow it may be.
    await retype(run.getByRole("textbox", { name: "Pace (min/km)" }), "400:00");
    await expect(run.getByText(/^Enter a pace of .+–.+min\/km\.$/)).toBeVisible();
    await retype(run.getByRole("textbox", { name: "Duration" }), "42");
    await expect(run.queryByText(/^Estimated/)).toBeNull();
    await retype(run.getByRole("textbox", { name: "Pace (min/km)" }), "7");
    await expect(run.getByText(/^Estimated distance: 6(\.0)?.km$/)).toBeVisible();
    // Too long a time is no better, nor is text that isn't one.
    for (const wrong of ["1500", "soon"]) {
      await retype(run.getByRole("textbox", { name: "Duration" }), wrong);
      await expect(run.getByRole("textbox", { name: "Duration" })).toBeInvalid();
      await expect(run.queryByText(/^Estimated/)).toBeNull();
    }
    await retype(run.getByRole("textbox", { name: "Duration" }), "42");
    await save(canvas);
  },
});

// Typing the value and going back to the choice by keyboard keeps focus in the step.
export const ChoiceKeepsFocus = meta.story({
  play: async ({ canvas }) => {
    const run = await cardOf(canvas, "1 Easy run");
    await userEvent.type(run.getByRole("textbox", { name: "Distance (km)" }), "5");
    await userEvent.tab({ shift: true });
    // The value it read would take the choice away, had focus not come to it.
    await expect(run.getByRole("button", { name: "Duration" })).toHaveFocus();
    await userEvent.tab();
    await expect(run.getByRole("textbox", { name: "Distance (km)" })).toHaveFocus();
    await waitFor(() => expect(run.queryByRole("button", { name: "Duration" })).toBeNull());
    // Emptied, the choice is back.
    await retype(run.getByRole("textbox", { name: "Distance (km)" }), "");
    await expect(run.getByRole("button", { name: "Duration" })).toBeVisible();
  },
});

// Nothing stated is ready; a choice shows only where there are two, and a pace only for cardio.
export const NothingStated = meta.story({
  args: { at: UNSTATED },
  play: async ({ canvas }) => {
    const hike = await cardOf(canvas, "1 Hike");
    await expect(canvas.getByText("Ready to use")).toBeVisible();
    await expect(hike.getByRole("button", { name: "Distance", pressed: true })).toBeVisible();
    const flow = await cardOf(canvas, "2 Mobility flow");
    await expect(flow.getByRole("textbox", { name: "Duration" })).toBeVisible();
    await expect(flow.queryByRole("button", { name: "Duration" })).toBeNull();
    await expect(flow.queryByRole("textbox", { name: /^Pace/ })).toBeNull();
    const carry = await cardOf(canvas, "3 Farmer's carry");
    await expect(carry.getByRole("textbox", { name: "Load (kg)" })).toHaveValue("24");
    await expect(carry.queryByRole("textbox", { name: /^Pace/ })).toBeNull();
    // Martial arts go by time alone: it asks for no reps and no load.
    const boxing = await cardOf(canvas, "5 Shadowboxing");
    await expect(boxing.queryByRole("textbox", { name: /^(Reps|Load)/ })).toBeNull();
    await retype(boxing.getByRole("textbox", { name: "Duration" }), "3");
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Still nothing");
    await save(canvas);
    await expect(savedTargets(0)).toEqual({});
    await expect(savedTargets(4)).toEqual({ duration: minutes(3) });
  },
});

// Several efforts are reached from the menu, each then a set with fields of its own.
export const SeveralEfforts = meta.story({
  args: { at: HIKE },
  play: async ({ canvas }) => {
    const hike = await cardOf(canvas, "1 Hike");
    await chooseIn(
      hike.getByRole("button", { name: "Actions for Hike" }),
      "Customize individual sets",
    );
    await waitFor(() => expect(canvas.getByRole("region", { name: "1 Hike" })).toHaveFocus());
    await expect(hike.getByText("1 set")).toBeVisible();
    await expect(hike.queryByText(/each/)).toBeNull();
    await userEvent.click(hike.getByRole("button", { name: "Add set" }));
    await expect(hike.getByText(/^2 sets · 12.km each$/)).toBeVisible();
    await expect(hike.queryByRole("button", { name: "Add warm-up set" })).toBeNull();
    await chooseIn(hike.getByRole("button", { name: "Actions for set 2" }), "Go by duration");
    await retype(hike.getByRole("textbox", { name: /^Duration.*, Set 2$/ }), "45");
    await save(canvas);
    const step = saves.last().steps[0];
    await expect(step).toMatchObject({
      sets: [{ targets: { distance: meters(12_000) } }, { targets: { duration: minutes(45) } }],
    });
  },
});

// An exercise just added is what it will be once saved: its pace is per its own distance at once,
// and a carry has none.
export const AddedPaces = meta.story({
  args: { at: HIKE },
  beforeEach: ({ msw }) => {
    const library = [CARDIO_EX.rowing, CARDIO_EX.swim, CARDIO_EX.weightedCarry];
    msw.use(...editorApi([HIKE], { saves, library }));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Exercise" }));
    const library = within(await canvas.findByRole("complementary", { name: "Exercise library" }));
    const paces = [
      { name: "Rowing", field: "Pace (min/500 m)", meters: 500 },
      { name: "Freestyle swim", field: "Pace (min/100 m)", meters: 100 },
    ];
    for (const { name } of paces) {
      await userEvent.click(await library.findByRole("button", { name: `Add ${name}` }));
      await canvas.findByRole("region", { name: new RegExp(`${name}$`) });
    }
    await userEvent.type(library.getByRole("searchbox", { name: "Search exercises" }), "carry");
    await userEvent.click(await library.findByRole("button", { name: "Add Farmer's carry" }));
    const carry = await cardOf(canvas, /Farmer's carry$/);
    await expect(carry.getByRole("textbox", { name: /^Distance/ })).toBeVisible();
    await expect(carry.queryByRole("textbox", { name: /^Pace/ })).toBeNull();
    for (const { name, field } of paces) {
      const card = await cardOf(canvas, new RegExp(`${name}$`));
      await retype(card.getByRole("textbox", { name: field }), "1:50");
    }
    await save(canvas);
    for (const [at, { name, field, meters: per }] of paces.entries()) {
      await expect(savedTargets(at + 1)?.pace).toEqual(secondsPerKilometer((110 * 1000) / per));
      const card = await cardOf(canvas, new RegExp(`${name}$`));
      await expect(card.getByRole("textbox", { name: field })).toHaveValue("1:50");
    }
  },
});

/** Every field and its unit stay in their card, and the page doesn't scroll sideways. */
const fits = async (canvas: Canvas, names: readonly string[]) => {
  for (const name of names) {
    const card = await canvas.findByRole("region", { name });
    const right = card.getBoundingClientRect().right;
    for (const part of card.querySelectorAll("input, button, th, td, span, div")) {
      await expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right + 1);
    }
    for (const input of card.querySelectorAll("input")) {
      await expect(input.scrollWidth).toBeLessThanOrEqual(input.clientWidth + 1);
    }
  }
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

// The longest pace and time show whole at the narrowest width, one by one too.
export const FitsNarrowestPhone = meta.story({
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    const run = await cardOf(canvas, "1 Easy run");
    await retype(run.getByRole("textbox", { name: "Distance (km)" }), "42.195");
    await retype(run.getByRole("textbox", { name: "Pace (min/km)" }), "10-12:30");
    const swim = await cardOf(canvas, "3 Freestyle swim");
    await userEvent.click(swim.getByRole("button", { name: "Customize individual sets" }));
    await retype(swim.getByRole("textbox", { name: /^Pace.*, Set 2$/ }), "10-12:30");
    await retype(swim.getByRole("textbox", { name: /^Distance.*, Set 2$/ }), "1500");
    await fits(canvas, ["1 Easy run", "2 Rowing", "3 Freestyle swim"]);
    // Each heading keeps to its own column.
    for (const text of [/^Distance/, /^Pace/]) {
      const [heading] = swim.getAllByText(text);
      await expect(heading?.scrollWidth).toBeLessThanOrEqual(heading?.clientWidth ?? 0);
    }
  },
});
