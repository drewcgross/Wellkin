import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { kilograms, seconds } from "../../../seed/routine-steps.ts";
import { NEW_ROUTINE_PATH } from "../../paths.ts";
import { DESKTOP, FRAME, PHONE, type Canvas, SMALL_PHONE } from "../routines-page.fixtures.tsx";
import { INCOMPLETE } from "./editor-routines.fixtures.ts";
import {
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  stepsOf,
  press,
  memberOf,
  DETAILS_MISSING,
  FIX_ERRORS,
  sees,
} from "./routine-editor.fixtures.tsx";
import { BY_ROUND, INTERVALS, LONG_SERIES, UPPER_BODY } from "./series-routines.fixtures.ts";
import { EX } from "./story-library.fixtures.ts";

// A series in the routine editor: its rounds, its recovery, what is added to it, and targets by
// round.

const saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Series",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([UPPER_BODY, INTERVALS, BY_ROUND, INCOMPLETE, LONG_SERIES], { saves }));
  },
});

const field = (within_: Canvas, name: string) => within_.getByRole("textbox", { name });
const savedSeries = () => {
  const series = saves.last().steps.find((step) => step.kind === "series");
  if (series?.kind !== "series") throw new Error("No series was saved");
  return series;
};
/** The exercise saved at `index` of the series. */
const savedMember = (index: number) => {
  const member = savedSeries().steps[index];
  if (member?.kind !== "exercise") throw new Error("No exercise was saved there");
  return member;
};
/** The load saved for each round of the series' first exercise, which differs by round. */
const savedLoads = () => {
  const { prescription } = savedMember(0);
  if (prescription.per !== "by_round") throw new Error("Its rounds are the same");
  return prescription.rounds.map(({ load }) => load);
};
/** Goes to the routine's page and back, so what shows is what was saved. */
const reopen = async (canvas: Canvas, name: string) => {
  await userEvent.click(canvas.getByRole("link", { name }));
  await userEvent.click(await canvas.findByRole("link", { name: "Edit" }));
  await canvas.findByRole("textbox", { name: "Routine name" });
};

// A new series is where the library adds to next. Empty, it saves and isn't ready.
export const StartsEmpty = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  play: async ({ canvas }) => {
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Finisher");
    await press(canvas, "Series");
    const card = await cardOf(canvas, "1 Series");
    await expect(card.getByText("Adding here")).toBeVisible();
    await expect(card.getByText(/^No exercises in this series yet/)).toBeVisible();
    await expect(field(card, "Rounds")).toHaveValue("3");
    await save(canvas);
    await expect(savedSeries().steps).toEqual([]);
    await sees(canvas, DETAILS_MISSING);
  },
});

// Each exercise goes in after the one before, and the series is called by what it holds.
export const AddFromLibrary = meta.story({
  args: { at: INCOMPLETE },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "1 Series");
    await press(card, "Add to series");
    const library = within(await canvas.findByRole("complementary", { name: "Exercise library" }));
    await expect(card.getByText("Adding here")).toBeVisible();
    await expect(library.getByText("#1 - Series")).toBeVisible();
    await userEvent.click(await library.findByRole("button", { name: "Add Goblet squat" }));
    await canvas.findByText("Goblet squat added");
    await userEvent.click(library.getByRole("button", { name: "Add Push-up" }));
    await canvas.findByText("Push-up added");
    await expect(canvas.getByRole("heading", { name: "Superset" })).toBeVisible();
    await expect(library.getByText("#1 - Superset")).toBeVisible();
    await expect(card.getByRole("group", { name: "1a Goblet squat" })).toBeVisible();
    await expect(card.getByRole("group", { name: "1b Push-up" })).toBeVisible();

    // Undo takes out only the last, and the library goes on adding here.
    await press(canvas, "Undo");
    await waitFor(() => expect(card.queryByRole("group", { name: "1b Push-up" })).toBeNull());
    await expect(card.getByText("Adding here")).toBeVisible();

    await userEvent.click(library.getByRole("button", { name: "Add to end" }));
    await expect(card.queryByText("Adding here")).toBeNull();
    await expect(card.getByRole("button", { name: "Add to series" })).toBeVisible();
  },
});

// On a phone the library covers the page; Done goes back to what was added.
export const AddOnPhone = meta.story({
  args: { at: UPPER_BODY },
  globals: PHONE,
  play: async ({ canvas }) => {
    await press(await cardOf(canvas, "1 Superset"), "Add to series");
    const library = within(await within(document.body).findByRole("dialog"));
    await userEvent.click(library.getByRole("button", { name: "Done" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Add to series" })).toHaveFocus(),
    );
    await press(canvas, "Add to series");
    const again = within(await within(document.body).findByRole("dialog"));
    await userEvent.click(await again.findByRole("button", { name: "Add Plank" }));
    await waitFor(() => expect(again.getAllByText("In routine")).toHaveLength(4));
    await userEvent.click(again.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(canvas.getByRole("group", { name: "1c Plank" })).toHaveFocus());
    await expect(canvas.getByRole("heading", { name: "Series" })).toBeVisible();
    await save(canvas);
    const before = stepsOf(UPPER_BODY).flatMap((step) =>
      step.kind === "series" ? step.steps : [],
    );
    const exercises = [...before, savedMember(before.length)];
    await expect(savedSeries().steps).toEqual(exercises);
    await expect(savedMember(before.length).exerciseId).toBe(EX.plank.id);
    await expect(savedSeries().steps.filter(({ kind }) => kind === "exercise")).toHaveLength(3);
  },
});

// Fewer rounds drop the last ones; a number that can't be used stays as typed.
export const ChangeRounds = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "1 Superset");
    await retype(field(card, "Rounds"), "0");
    await expect(field(card, "Rounds")).toHaveValue("0");
    await expect(field(card, "Rounds")).toBeInvalid();
    await expect(card.getByText("Enter a whole number from 1 to 100.")).toBeVisible();
    await sees(canvas, FIX_ERRORS);
    await press(canvas, "Save");
    await waitFor(() => expect(field(card, "Rounds")).toHaveFocus());
    await retype(field(card, "Rounds"), "5");
    await expect(field(card, "Rounds")).toBeValid();
    await save(canvas);
    await expect(savedSeries().rounds).toBe(5);
    await expect(savedSeries().steps).toEqual(
      stepsOf(UPPER_BODY).flatMap((step) => (step.kind === "series" ? step.steps : [])),
    );
    await retype(field(card, "Rounds"), "1");
    await expect(card.getByText("round")).toBeVisible();
    await save(canvas);
    await expect(savedSeries().rounds).toBe(1);
  },
});

// Recovery is asked for, moves by 15 seconds at a press, and is empty again at zero.
export const RoundRecovery = meta.story({
  args: { at: INTERVALS },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "2 Intervals");
    await press(card, "Add recovery between rounds");
    const recovery = await card.findByRole("textbox", { name: "Recovery between rounds" });
    await waitFor(() => expect(recovery).toHaveFocus());
    await press(card, "15 seconds more recovery");
    await expect(recovery).toHaveValue("0:15");
    await press(card, "15 seconds more recovery");
    await expect(recovery).toHaveValue("0:30");
    await press(card, "15 seconds less recovery");
    await press(card, "15 seconds less recovery");
    await expect(recovery).toHaveValue("");
    await retype(recovery, "soon");
    await expect(recovery).toHaveValue("soon");
    await sees(canvas, FIX_ERRORS);
    await retype(recovery, "1:30-2:00");
    await press(card, "15 seconds more recovery");
    await save(canvas);
    await expect(savedSeries().recovery?.time).toEqual(seconds(105, 135));
  },
});

// One exercise takes more load in its last round; the other keeps the same in all of them. What
// was typed is what shows after it is saved and opened again.
export const VaryByRound = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Barbell bench press" }),
      "Edit rounds",
    );
    const bench = await memberOf(canvas, "1a Barbell bench press");
    await waitFor(() => expect(field(bench, "Reps, Round 1")).toHaveFocus());
    await expect(bench.queryByRole("textbox", { name: /Recovery/ })).toBeNull();
    await retype(field(bench, "Load (kg), Round 3"), "65");
    await retype(field(bench, "RIR, Round 3"), "0-1");
    await press(bench, "Done");
    await waitFor(() => expect(bench.getByRole("button", { name: "Edit rounds" })).toHaveFocus());
    const lines = () => bench.getAllByRole("listitem").map((line) => line.textContent);
    const written = [
      expect.stringMatching(/^Rounds 1–2 · 8.reps · 60.kg$/),
      expect.stringMatching(/^Round 3 · 8.reps · 65.kg · 0\W*–\W*1.RIR$/),
    ];
    await expect(lines()).toEqual(written);
    await save(canvas);
    await expect(savedLoads()).toEqual([kilograms(60), kilograms(60), kilograms(65)]);
    const [, before] = stepsOf(UPPER_BODY);
    await expect(savedMember(1)).toEqual(before?.kind === "series" && before.steps[1]);

    await reopen(canvas, "Upper body superset");
    const opened = await memberOf(canvas, "1a Barbell bench press");
    await expect(opened.getAllByRole("listitem").map((line) => line.textContent)).toEqual(written);
    await press(opened, "Edit rounds");
    await expect(field(opened, "RIR, Round 3")).toHaveValue("0–1");
    await expect(field(opened, "Load (kg), Round 1")).toHaveValue("60");
    await expect(field(opened, "RIR, Round 1")).toHaveValue("");
  },
});

// Rounds that are the same again are edited together again.
export const SameAsFirst = meta.story({
  args: { at: BY_ROUND },
  play: async ({ canvas }) => {
    const bench = await memberOf(canvas, "1a Barbell bench press");
    await press(bench, "Edit rounds");
    await retype(field(bench, "Load (kg), Round 3"), "heavy");
    await expect(bench.getByText("Enter a number like 20 or 20–25.")).toBeVisible();
    await userEvent.click(bench.getByRole("button", { name: "Actions for round 1" }));
    const menu = within(await within(document.body).findByRole("menu"));
    await expect(menu.queryByRole("menuitem", { name: "Same as round 1" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await chooseIn(bench.getByRole("button", { name: "Actions for round 3" }), "Same as round 1");
    await expect(field(bench, "Load (kg), Round 3")).toHaveValue("60");
    await press(canvas, "Undo");
    await expect(field(bench, "Load (kg), Round 3")).toHaveValue("heavy");
    await chooseIn(bench.getByRole("button", { name: "Actions for round 3" }), "Same as round 1");
    await press(bench, "Done");
    await expect(field(bench, "Load (kg)")).toHaveValue("60");
    // Its button is gone with what differed, so focus goes to the exercise.
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "1a Barbell bench press" })).toHaveFocus(),
    );
    await save(canvas);
    await expect(savedMember(0).prescription.per).toBe("every_round");
  },
});

// More rounds go on as the last one did, and fewer leave out the last.
export const RoundsWhileVaried = meta.story({
  args: { at: BY_ROUND },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "1 Superset");
    const bench = await memberOf(canvas, "1a Barbell bench press");
    await retype(field(card, "Rounds"), "4");
    await expect(await bench.findByText(/^Rounds 3–4 · 8.reps · 65.kg$/)).toBeVisible();
    // A round like the one before it comes back with one more, so there is nothing to undo.
    await retype(field(card, "Rounds"), "3");
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();
    await retype(field(card, "Rounds"), "2");
    await expect(await bench.findByRole("textbox", { name: "Load (kg)" })).toHaveValue("60");
    await expect(canvas.getByText("Superset cut to 2 rounds")).toBeVisible();
    await press(canvas, "Undo");
    await expect(field(card, "Rounds")).toHaveValue("3");
    await expect(await bench.findByText(/^Round 3 · 8.reps · 65.kg$/)).toBeVisible();
    await waitFor(() => expect(canvas.getByRole("region", { name: "1 Superset" })).toHaveFocus());
    await retype(field(card, "Rounds"), "2");
    await save(canvas);
    await expect(savedSeries().rounds).toBe(2);
    await expect(savedMember(0).prescription.per).toBe("every_round");
  },
});

// A note on a series, on an exercise in it, and the longest of everything on a narrow phone.
export const Notes = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for series 1" }),
      "Add a note",
    );
    const card = await cardOf(canvas, "1 Superset");
    await waitFor(() => expect(field(card, "Series note")).toHaveFocus());
    await retype(field(card, "Series note"), "Share a bench.");
    await chooseIn(
      card.getByRole("button", { name: "Actions for Barbell bent-over row" }),
      "Add a note",
    );
    const row = await memberOf(canvas, "1b Barbell bent-over row");
    await waitFor(() => expect(field(row, "Exercise note")).toHaveFocus());
    await retype(field(row, "Exercise note"), "Pause at the top.");
    await save(canvas);
    await expect(savedSeries().note).toBe("Share a bench.");
    await expect(savedMember(1).note).toBe("Pause at the top.");
    // The note keeps clear of the fields over it.
    const above = field(row, "RIR").getBoundingClientRect().bottom;
    const gap = field(row, "Exercise note").getBoundingClientRect().top - above;
    await expect(gap).toBeGreaterThanOrEqual(8);
  },
});

const longSeries = async (canvas: Canvas) => {
  const card = await cardOf(canvas, "1 Series");
  const long = within(await card.findByRole("group", { name: /^1a Half-kneeling/ }));
  await press(long, "Edit rounds");
  await expect(field(long, "Load (kg), Round 12")).toHaveValue("22.5–25");
  await expect(field(card, "Recovery between rounds")).toHaveValue("10:30–12:30");
  await expect(field(card, "Instruction")).toBeVisible();
  // Every value shows whole, and nothing is wider than the page.
  for (const input of card.getAllByRole<HTMLInputElement>("textbox")) {
    await expect(input.scrollWidth, input.name).toBeLessThanOrEqual(input.clientWidth);
  }
  const form = document.querySelector("form");
  await expect(form?.scrollWidth).toBe(form?.clientWidth);
};

export const LongSeries = meta.story({
  args: { at: LONG_SERIES },
  play: async ({ canvas }) => longSeries(canvas),
});

export const LongSeriesSmall = meta.story({
  args: { at: LONG_SERIES },
  globals: SMALL_PHONE,
  play: async ({ canvas }) => longSeries(canvas),
});

// An invalid field, an empty one and the focused one, each read on the card's dark surface.
export const InvalidInCard = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    const bench = await memberOf(canvas, "1a Barbell bench press");
    await retype(field(bench, "Load (kg)"), "heavy");
    await expect(field(bench, "Load (kg)")).toBeInvalid();
    await expect(bench.getByText("Enter a number like 20 or 20–25.")).toBeVisible();
    await sees(canvas, FIX_ERRORS);
    await userEvent.click(field(bench, "RIR"));
    await expect(field(bench, "RIR")).toHaveFocus();
  },
});
