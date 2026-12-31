import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME } from "../routines-page.fixtures.tsx";
import { SUPERSET } from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  stepsOf,
} from "./routine-editor.fixtures.tsx";
import { LIBRARY, SERIES_EX } from "./story-library.fixtures.ts";
import {
  BY_ROUND,
  INTERVALS,
  MANY_ROUNDS,
  TO_BREAK,
  UPPER_BODY,
} from "./series-routines.fixtures.ts";

// Moving steps into a series, inside it and out again, and undoing it.

const saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Series moves",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(
      ...editorApi([UPPER_BODY, BY_ROUND, INTERVALS, SUPERSET, MANY_ROUNDS, TO_BREAK], {
        saves,
        library: [...LIBRARY, ...Object.values(SERIES_EX)],
      }),
    );
  },
});

const actionsOf = (canvas: Canvas, name: string) =>
  canvas.findByRole("button", { name: `Actions for ${name}` });
/** Opens the dialog that asks where `name` moves to. */
const openMove = async (canvas: Canvas, name: string) => {
  await chooseIn(await actionsOf(canvas, name), "Move into a series");
  return within(await within(document.body).findByRole("dialog"));
};
const undo = async (canvas: Canvas) =>
  userEvent.click(await canvas.findByRole("button", { name: "Undo" }));
/** Renames the routine so it can be saved, and saves the steps as they stand. */
const savedAfterRename = async (canvas: Canvas) => {
  await retype(canvas.getByRole("textbox", { name: "Routine name" }), "Renamed");
  await save(canvas);
  return saves.last().steps;
};

// Moved in, it takes the series' rounds and keeps its targets; Undo puts back what was there.
export const IntoAndUndo = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    const cancelled = await openMove(canvas, "Push-up");
    await userEvent.click(cancelled.getByRole("button", { name: "Cancel" }));
    await waitFor(async () => expect(await actionsOf(canvas, "Push-up")).toHaveFocus());

    const dialog = await openMove(canvas, "Push-up");
    await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    await expect(await canvas.findByText("Push-up moved into #1 - Series")).toBeVisible();
    const moved = await canvas.findByRole("group", { name: "1c Push-up" });
    await waitFor(() => expect(moved).toHaveFocus());
    await expect(
      within(moved).getByRole("combobox", { name: "What each round targets" }),
    ).toHaveDisplayValue(/failure/i);

    await undo(canvas);
    const back = await canvas.findByRole("region", { name: "2 Push-up" });
    await waitFor(() => expect(back).toHaveFocus());
    await expect(canvas.getByRole("heading", { name: "Superset" })).toBeVisible();
    await expect(await savedAfterRename(canvas)).toEqual(stepsOf(UPPER_BODY));
  },
});

// Sets that differ become rounds. What a round can't hold is said first, and Undo brings it back.
export const VariedSetsIntoNew = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    const dialog = await openMove(canvas, "Barbell back squat");
    await userEvent.click(dialog.getByRole("radio", { name: /^A new series/ }));
    await expect(dialog.getByText("Its 2 warm-up sets are left out.")).toBeVisible();
    await expect(
      dialog.getByText("A note on its sets or their recovery is left out."),
    ).toBeVisible();
    await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    const card = await cardOf(canvas, "2 Series");
    await expect(card.getByRole("textbox", { name: "Rounds" })).toHaveValue("3");
    await expect(
      card.getAllByRole("listitem", { name: "" }).map((line) => line.textContent),
    ).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^Rounds 1–2 · 5.reps · 80.kg · 2.RIR$/),
        expect.stringMatching(/^Round 3 · .*70.kg$/),
      ]),
    );
    await undo(canvas);
    await canvas.findByRole("region", { name: "2 Barbell back squat" });
    await expect(await savedAfterRename(canvas)).toEqual(stepsOf(SUPERSET));
  },
});

// Sets the series has no round for are said first too, for the series chosen.
export const MoreSetsThanRounds = meta.story({
  args: { at: TO_BREAK },
  play: async ({ canvas }) => {
    const warning = "Its last set is left out, as the series has fewer rounds.";
    const same = await openMove(canvas, "Barbell back squat");
    await expect(same.queryByText(/left out/)).toBeNull();
    await userEvent.click(same.getByRole("button", { name: "Cancel" }));

    const squat = await cardOf(canvas, "2 Barbell back squat");
    await userEvent.click(squat.getByRole("button", { name: "Customize individual sets" }));
    await retype(squat.getByRole("textbox", { name: "Load (kg), Set 4" }), "90");
    const dialog = await openMove(canvas, "Barbell back squat");
    await expect(dialog.getByText(warning)).toBeVisible();
    await userEvent.click(dialog.getByRole("radio", { name: /^A new series/ }));
    await expect(dialog.queryByText(warning)).toBeNull();
    await userEvent.click(dialog.getByRole("radio", { name: /^#1/ }));
    await expect(dialog.getByText(warning)).toBeVisible();
  },
});

// Of more rounds than a step has sets, those that go are said first; Cancel goes back to the menu.
export const OutOfManyRounds = meta.story({
  args: { at: MANY_ROUNDS },
  play: async ({ canvas }) => {
    const askOut = async () => {
      await chooseIn(await actionsOf(canvas, "Run"), "Move out of series");
      return within(await within(document.body).findByRole("alertdialog"));
    };
    const cancelled = await askOut();
    await expect(
      cancelled.getByText("Its last 10 rounds are left out, as an exercise has at most 50 sets."),
    ).toBeVisible();
    await userEvent.click(cancelled.getByRole("button", { name: "Cancel" }));
    await waitFor(async () => expect(await actionsOf(canvas, "Run")).toHaveFocus());
    await userEvent.click((await askOut()).getByRole("button", { name: "Move" }));
    const out = await canvas.findByRole("region", { name: "2 Run" });
    await waitFor(() => expect(out).toHaveFocus());
    await undo(canvas);
    await expect(await savedAfterRename(canvas)).toEqual(stepsOf(MANY_ROUNDS));
  },
});

// A rest or an instruction goes only into a series that is there.
export const RestInto = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    const dialog = await openMove(canvas, "Rest");
    await expect(dialog.queryByRole("radio", { name: /^A new series/ })).toBeNull();
    await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    const card = await cardOf(canvas, "1 Series");
    await expect(card.getByRole("textbox", { name: "Rest" })).toHaveValue("2–3 min");
    await chooseIn(card.getByRole("button", { name: "Actions for Rest" }), "Move up");
    const steps = await savedAfterRename(canvas);
    const [, series] = steps;
    await expect(series?.kind === "series" && series.steps.map(({ kind }) => kind)).toEqual([
      "exercise",
      "rest",
      "exercise",
    ]);
  },
});

// Moved out, it follows the series with a set for each round, and Undo puts it back.
export const OutAndUndo = meta.story({
  args: { at: BY_ROUND },
  play: async ({ canvas }) => {
    await chooseIn(await actionsOf(canvas, "Barbell bench press"), "Move out of series");
    await expect(
      await canvas.findByText("Barbell bench press moved out of #1 - Series"),
    ).toBeVisible();
    const out = await canvas.findByRole("region", { name: "2 Barbell bench press" });
    await waitFor(() => expect(out).toHaveFocus());
    await expect(within(out).getByText(/^2 × 8.reps · 60.kg$/)).toBeVisible();
    await expect(within(out).getByText(/^1 × 8.reps · 65.kg$/)).toBeVisible();
    await undo(canvas);
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "1a Barbell bench press" })).toHaveFocus(),
    );
    await expect(await savedAfterRename(canvas)).toEqual(stepsOf(BY_ROUND));
  },
});

// Its distance reads in metres in the series, and in kilometres once it is out of it.
export const OutOfIntervals = meta.story({
  args: { at: INTERVALS },
  play: async ({ canvas }) => {
    const series = await cardOf(canvas, "2 Intervals");
    await chooseIn(series.getByRole("button", { name: "Actions for Run" }), "Move out of series");
    const run = await cardOf(canvas, "3 Run");
    await expect(run.getAllByRole("textbox", { name: /^Distance/ })[0]).toHaveValue("0.4");
    await expect(run.getByRole("textbox", { name: "Pace (min/km)" })).toHaveValue("4:30–5:00");
  },
});

// A series left with only a rest is as empty as one with nothing in it, and says so.
export const OnlyRestLeft = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    const dialog = await openMove(canvas, "Rest");
    await userEvent.click(dialog.getByRole("button", { name: "Move" }));
    await chooseIn(await actionsOf(canvas, "Barbell bench press"), "Remove");
    await chooseIn(await actionsOf(canvas, "Barbell bent-over row"), "Remove");
    const card = await cardOf(canvas, "1 Series");
    await expect(card.getByRole("textbox", { name: "Rest" })).toBeVisible();
    await expect(card.getByText(/^No exercises in this series yet/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Add an exercise to series 1" })).toBeVisible();
  },
});

// Removing moves focus to the step beside it, and the last one's to the empty series.
export const RemoveFromSeries = meta.story({
  args: { at: UPPER_BODY },
  play: async ({ canvas }) => {
    await chooseIn(await actionsOf(canvas, "Barbell bench press"), "Remove");
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "1a Barbell bent-over row" })).toHaveFocus(),
    );
    await chooseIn(await actionsOf(canvas, "Barbell bent-over row"), "Remove");
    await waitFor(() => expect(canvas.getByRole("region", { name: "1 Series" })).toHaveFocus());
    await expect(canvas.getByText(/^No exercises in this series yet/)).toBeVisible();
    await undo(canvas);
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "1a Barbell bent-over row" })).toHaveFocus(),
    );
  },
});

// A copy of an exercise stays in its series, with its rounds; a series is copied whole.
export const Duplicate = meta.story({
  args: { at: BY_ROUND },
  play: async ({ canvas }) => {
    await chooseIn(await actionsOf(canvas, "Barbell bench press"), "Duplicate");
    const copy = within(await canvas.findByRole("group", { name: "1b Barbell bench press" }));
    await expect(copy.getByText(/^Round 3 · 8.reps · 65.kg$/)).toBeVisible();
    await undo(canvas);
    await chooseIn(await actionsOf(canvas, "series 1"), "Duplicate");
    await expect(await canvas.findByRole("region", { name: "3 Superset" })).toBeVisible();
    await save(canvas);
    const [first, second] = saves.last().steps;
    if (first?.kind !== "series" || second?.kind !== "series") throw new Error("Not two series");
    await expect(second.id).not.toBe(first.id);
    await expect(second.steps[0]).toMatchObject({
      prescription: first.steps[0]?.kind === "exercise" ? first.steps[0].prescription : {},
    });
  },
});
