import { delay, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure, GET as GET_EXERCISE } from "../../exercises-page.fixtures.tsx";
import { DESKTOP, FRAME, PHONE } from "../routines-page.fixtures.tsx";
import { REWORKED, SPRING } from "./changed-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  type Saves,
  stepsOf,
} from "./routine-editor.fixtures.tsx";
import { EX, LIBRARY, SERIES_EX } from "./story-library.fixtures.ts";

// What the editor offers on a step whose exercise changed, retired or was removed.

let saves: Saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Changed exercises",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: SPRING },
  beforeEach: ({ msw }) => {
    saves = newSaves();
    msw.use(...editorApi([SPRING, REWORKED], { saves, library: [...LIBRARY, SERIES_EX.pullUp] }));
  },
});

const page = () => within(document.body);
const press = async (canvas: Canvas, name: string | RegExp) =>
  userEvent.click(await canvas.findByRole("button", { name }));
const memberOf = async (canvas: Canvas, name: string) =>
  within(await canvas.findByRole("group", { name }));
const dialog = async (name: string) => within(await page().findByRole("dialog", { name }));
const library = async () => page().findByRole("heading", { name: "Exercise library" });
const status = async (canvas: Canvas, text: string) =>
  expect(await canvas.findByText(text)).toBeVisible();

/** The library, opened to replace the exercise of `card`, whose place it reads. */
const replaceIn = async (card: Canvas, place: string) => {
  await press(card, /^Replace /);
  await library();
  await expect(await page().findByText(place)).toBeVisible();
};

// Only a saved change is said, so a routine opened and saved for something else keeps it all.
export const SavingKeepsWhatWasAdopted = meta.story({
  play: async ({ canvas }) => {
    const squat = await memberOf(canvas, "2a Goblet squat");
    await expect(squat.getByText("Updated in the library: load is now the total.")).toBeVisible();
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Spring");
    await save(canvas);
    await expect(saves.last().steps).toEqual(stepsOf(SPRING));
    await expect(squat.getByRole("button", { name: "Review changes" })).toBeVisible();
  },
});

// Before and now, and the target that counts something else; Cancel leaves the notice as it was.
export const ReviewInSeries = meta.story({
  play: async ({ canvas }) => {
    const squat = await memberOf(canvas, "2a Goblet squat");
    await press(squat, "Review changes");
    const review = await dialog("Review changes to Goblet squat");
    // Its colours are the page's, not the series'.
    await expect(page().getByRole("dialog").closest(".surface-brand-tokens")).toBeNull();
    const basis = within(review.getByRole("region", { name: "Load recorded" }));
    await expect(basis.getAllByRole("definition").map((each) => each.textContent)).toEqual([
      "Per implement",
      "Total load",
    ]);
    await expect(review.queryByRole("region", { name: "Movement" })).toBeNull();
    await expect(review.getByRole("region", { name: "Targets to check" })).toHaveTextContent(
      "Load: 16 kg",
    );
    await userEvent.click(review.getByRole("button", { name: "Cancel" }));
    const again = squat.getByRole("button", { name: "Review changes" });
    await waitFor(() => expect(again).toHaveFocus());
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();

    await userEvent.click(again);
    await userEvent.click(page().getByRole("button", { name: "Use current" }));
    await status(canvas, "Goblet squat updated");
    await expect(squat.queryByText(/^Updated in the library/)).toBeNull();
    await expect(squat.getByRole("textbox", { name: /^Load/ })).toHaveValue("16");
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "2a Goblet squat" })).toHaveFocus(),
    );
    await save(canvas);
    await expect(saves.last().steps[1]).toMatchObject({
      steps: [{ exerciseId: EX.gobletSquat.id, exerciseVersion: 3 }, {}],
    });
  },
});

// What it no longer records is listed, set by set, before it goes; Undo puts it all back.
export const ReviewByRound = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    const pullUp = await memberOf(canvas, "2a Pull-up");
    await press(pullUp, "Review changes");
    const review = await dialog("Review changes to Pull-up");
    await expect(
      review.getByRole("region", { name: "Targets that will be removed" }),
    ).toHaveTextContent("Assistance: 20 kg, 25 kg");
    await expect(review.getByRole("region", { name: "Targets to check" })).toHaveTextContent(
      "Repetitions: 8, 6",
    );
    await userEvent.click(review.getByRole("button", { name: "Use current" }));
    await status(canvas, "Pull-up updated");
    await press(canvas, "Undo");
    await expect(pullUp.getByRole("button", { name: "Review changes" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

/** The dialog left open, for how it looks. */
const reviewing = async (card: Canvas, name: string) => {
  await press(card, "Review changes");
  await expect(await page().findByRole("dialog", { name })).toBeVisible();
  await expect(page().getByRole("button", { name: "Use current" })).toBeVisible();
};

export const ReviewOpen = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) =>
    reviewing(await cardOf(canvas, "1 Barbell curl"), "Review changes to Barbell curl"),
});

export const ReviewByRoundOpen = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) =>
    reviewing(await memberOf(canvas, "2a Pull-up"), "Review changes to Pull-up"),
});

export const ReviewInSeriesOpen = meta.story({
  play: async ({ canvas }) =>
    reviewing(await memberOf(canvas, "2a Goblet squat"), "Review changes to Goblet squat"),
});

export const ReplaceAsks = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    await press(await memberOf(canvas, "2b Removed exercise"), "Replace Removed exercise");
    await press(page(), "Replace with Push-up");
    await expect(
      await page().findByRole("dialog", { name: "Replace with Push-up?" }),
    ).toBeVisible();
  },
});

// Beside the page the library is no dialog, so nothing but the editor brings focus back.
export const ReplaceCancelled = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    const removed = await memberOf(canvas, "2b Removed exercise");
    await press(removed, "Replace Removed exercise");
    await press(page(), "Replace with Push-up");
    const asked = await dialog("Replace with Push-up?");
    await userEvent.click(asked.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(removed.getByRole("button", { name: "Replace Removed exercise" })).toHaveFocus(),
    );
  },
});

export const Replacing = meta.story({
  play: async ({ canvas }) =>
    replaceIn(await cardOf(canvas, "1 Barbell upright row"), "#1 - Barbell upright row"),
});

// Text that can't be used was typed too, so it is listed as it stands and comes back.
export const ReviewTypedText = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    const curl = await cardOf(canvas, "1 Barbell curl");
    await press(curl, "Review changes");
    const review = await dialog("Review changes to Barbell curl");
    await expect(
      within(review.getByRole("region", { name: "Records" }))
        .getAllByRole("definition")
        .map((each) => each.textContent),
    ).toEqual([
      "Repetitions, setting, and reps in reserve",
      "Repetitions, hold, load, and reps in reserve",
    ]);
    await expect(
      review.getByRole("region", { name: "Targets that will be removed" }),
    ).toHaveTextContent("Setting: Blue band");
    await userEvent.click(review.getByRole("button", { name: "Use current" }));
    // What it records now is offered, empty.
    await expect(await curl.findByRole("textbox", { name: /^Load/ })).toHaveValue("");
    await expect(curl.queryByRole("textbox", { name: "Setting" })).toBeNull();
    await press(canvas, "Undo");
    await expect(await curl.findByRole("textbox", { name: "Setting" })).toHaveValue("Blue band");
  },
});

// Nothing would go, so it is done at once: the same sets, for another exercise.
export const Replace = meta.story({
  play: async ({ canvas }) => {
    const row = await cardOf(canvas, "1 Barbell upright row");
    await replaceIn(row, "#1 - Barbell upright row");
    await press(page(), "Replace with Barbell curl");
    const curl = await cardOf(canvas, "1 Barbell curl");
    await status(canvas, "Barbell upright row replaced with Barbell curl");
    await waitFor(() =>
      expect(canvas.getByRole("region", { name: "1 Barbell curl" })).toHaveFocus(),
    );
    await expect(page().queryByRole("heading", { name: "Exercise library" })).toBeNull();
    await expect(curl.queryByRole("button", { name: /^Replace/ })).toBeNull();
    await expect(curl.getByRole("textbox", { name: "Reps" })).toHaveValue("10");
    await expect(curl.getByRole("textbox", { name: /^Load/ })).toHaveValue("30");
    await save(canvas);
    const [sent] = saves.last().steps;
    const [was] = stepsOf(SPRING);
    await expect(sent).toEqual({ ...was, exerciseId: EX.curl.id, exerciseVersion: 3 });
  },
});

// Targets that mean something else are listed first; Cancel keeps them, and Undo restores them.
export const ReplaceLosing = meta.story({
  args: { at: REWORKED },
  globals: PHONE,
  play: async ({ canvas }) => {
    const removed = await memberOf(canvas, "2b Removed exercise");
    await expect(
      removed.getByText("This exercise was removed. Its targets are kept."),
    ).toBeVisible();
    await replaceIn(removed, "#2b - Removed exercise");
    await press(page(), "Push-up");
    await press(page(), "Replace with this exercise");
    const asked = await dialog("Replace with Push-up?");
    // The library is gone first: one dialog at a time.
    await expect(page().getAllByRole("dialog")).toHaveLength(1);
    // A push-up counts no load at all, so it isn't said to count it otherwise.
    await expect(asked.getByText(/^Push-up doesn't record these targets/)).toBeVisible();
    await expect(asked.queryByText(/mean something else/)).toBeNull();
    await expect(asked.getByRole("list")).toHaveTextContent("Load: 10 kg");
    await userEvent.click(asked.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(removed.getByRole("button", { name: "Replace Removed exercise" })).toHaveFocus(),
    );
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();

    await press(removed, "Replace Removed exercise");
    await press(page(), "Replace with Push-up");
    await userEvent.click(
      (await dialog("Replace with Push-up?")).getByRole("button", { name: "Replace" }),
    );
    const pushUp = await memberOf(canvas, "2b Push-up");
    await expect(pushUp.queryByRole("button", { name: /^Replace/ })).toBeNull();
    await press(canvas, "Undo");
    await expect(
      (await memberOf(canvas, "2b Removed exercise")).getByRole("button", {
        name: "Replace Removed exercise",
      }),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// What it records another way is told apart from what it doesn't record at all.
export const ReplaceLosingBoth = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    await press(await memberOf(canvas, "2b Removed exercise"), "Replace Removed exercise");
    await userEvent.type(
      await page().findByRole("searchbox", { name: "Search exercises" }),
      "Leg swing",
    );
    await press(page(), "Replace with Leg swing");
    const asked = await dialog("Replace with Leg swing?");
    const [notRecorded, otherwise] = asked.getAllByRole("list");
    await expect(notRecorded).toHaveTextContent(/^Load: 10 kg$/);
    await expect(notRecorded?.previousSibling).toHaveTextContent(/doesn't record these targets/);
    await expect(otherwise).toHaveTextContent(/^Repetitions: 12, 10, 8$/);
    await expect(otherwise?.previousSibling).toHaveTextContent(/mean something else/);
  },
});

// A second click while the exercise loads is about a step already replaced: it does nothing.
export const ReplaceClickedTwice = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(GET_EXERCISE, async ({ request }) => {
        const { id } = z.object({ id: z.string() }).parse(await request.clone().json());
        await delay(200);
        return id === EX.plank.id ? failure("internal", 500) : undefined;
      }),
    );
  },
  play: async ({ canvas }) => {
    const row = await cardOf(canvas, "1 Barbell upright row");
    await replaceIn(row, "#1 - Barbell upright row");
    const choose = await page().findByRole("button", { name: "Replace with Barbell curl" });
    choose.click();
    choose.click();
    await status(canvas, "Barbell upright row replaced with Barbell curl");
    // Exercises land in the order they were clicked: once this one fails to, the second click has
    // done all it does.
    await press(canvas, "Exercise");
    await press(page(), "Add Plank");
    await expect(await page().findByRole("button", { name: "Retry" })).toBeVisible();
    await press(canvas, "Undo");
    await cardOf(canvas, "1 Barbell upright row");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// Closing the library leaves the exercise alone, and the library adds to the end again.
export const ReplaceThenDont = meta.story({
  play: async ({ canvas }) => {
    const row = await cardOf(canvas, "1 Barbell upright row");
    await replaceIn(row, "#1 - Barbell upright row");
    await press(page(), "Close the exercise library");
    await waitFor(() =>
      expect(row.getByRole("button", { name: "Replace Barbell upright row" })).toHaveFocus(),
    );
    await press(canvas, "Replace Barbell upright row");
    await press(page(), "Add to end");
    await expect(page().getByText("End of routine")).toBeVisible();
    await press(page(), "Add Barbell curl");
    await cardOf(canvas, "4 Barbell curl");
  },
});

// A removed exercise is left to do, and saving waits for nobody.
export const RemovedIsLeftToDo = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("link", { name: "Replace or remove exercise 2b" }),
    );
    const removed = await memberOf(canvas, "2b Removed exercise");
    await waitFor(() =>
      expect(removed.getByRole("button", { name: "Replace Removed exercise" })).toHaveFocus(),
    );
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Still reworked");
    await save(canvas);
    await expect(saves.last().steps).toEqual(stepsOf(REWORKED));
  },
});

// A new name or better instructions are no change of meaning.
export const OnlyRenamed = meta.story({
  play: async ({ canvas }) => {
    const pushUp = await memberOf(canvas, "2b Push-up");
    await expect(pushUp.queryByText(/library/)).toBeNull();
    await expect(pushUp.queryByRole("button", { name: "Review changes" })).toBeNull();
  },
});
