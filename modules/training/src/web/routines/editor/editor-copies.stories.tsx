import { delay, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME } from "../routines-page.fixtures.tsx";
import { REWORKED, SPRING } from "./changed-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  EDIT,
  editorApi,
  EditorAt,
  newSaves,
  save,
  type Saves,
} from "./routine-editor.fixtures.tsx";
import { LIBRARY, SERIES_EX } from "./story-library.fixtures.ts";

// Copies of steps whose exercise changed, retired or was removed.

let saves: Saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Copies of changed exercises",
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
const press = async (canvas: Canvas, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));
const memberOf = async (canvas: Canvas, name: string) =>
  within(await canvas.findByRole("group", { name }));
const dialog = async (name: string) => within(await page().findByRole("dialog", { name }));
const status = async (canvas: Canvas, text: string) =>
  expect(await canvas.findByText(text)).toBeVisible();

// A copy waits for review as its original does, whatever becomes of that one before the save.
export const DuplicateChanged = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Barbell curl" }),
      "Duplicate",
    );
    const copy = await cardOf(canvas, "2 Barbell curl");
    await expect(copy.getByRole("textbox", { name: "Setting" })).toHaveValue("Blue band");
    await expect(copy.getByRole("button", { name: "Review changes" })).toBeVisible();
    const original = await cardOf(canvas, "1 Barbell curl");
    await press(original, "Review changes");
    await userEvent.click(page().getByRole("button", { name: "Use current" }));
    await status(canvas, "Barbell curl updated");
    await save(canvas);
    await expect(original.queryByRole("button", { name: "Review changes" })).toBeNull();
    await expect(copy.getByRole("textbox", { name: "Setting" })).toHaveValue("Blue band");
    await expect(copy.getByRole("button", { name: "Review changes" })).toBeVisible();
  },
});

// So does each exercise in a copied series, a removed one too.
export const DuplicateChangedSeries = meta.story({
  args: { at: REWORKED },
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for series 2" }),
      "Duplicate",
    );
    await chooseIn(canvas.getByRole("button", { name: "Actions for series 2" }), "Remove series");
    await save(canvas);
    const pullUp = await memberOf(canvas, "2a Pull-up");
    await press(pullUp, "Review changes");
    const review = await dialog("Review changes to Pull-up");
    await expect(review.getByRole("region", { name: "Records" })).toHaveTextContent(
      "Repetitions and assistance",
    );
    await expect(
      review.getByRole("region", { name: "Targets that will be removed" }),
    ).toHaveTextContent("Assistance: 20 kg, 25 kg");
    await userEvent.click(review.getByRole("button", { name: "Cancel" }));
    const removed = await memberOf(canvas, "2b Removed exercise");
    await expect(removed.getByRole("button", { name: "Replace Removed exercise" })).toBeVisible();
  },
});

// A retired exercise can't be added anew, but a copy of its step stays as that does.
export const DuplicateRetired = meta.story({
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Barbell upright row" }),
      "Duplicate",
    );
    await save(canvas);
    const copy = await cardOf(canvas, "2 Barbell upright row");
    await expect(copy.getByRole("button", { name: "Replace Barbell upright row" })).toBeVisible();
    const [first, second] = saves.last().steps;
    await expect(second).toMatchObject({ copiedFrom: first?.id });
    await expect(second).not.toHaveProperty("exerciseVersion");
  },
});

// A copy made while its original is being saved comes from that one once it is.
export const DuplicateWhileSaving = meta.story({
  args: { at: REWORKED },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(EDIT, async () => {
        await delay(400);
        return undefined;
      }),
    );
  },
  play: async ({ canvas }) => {
    const actions = () => canvas.getAllByRole("button", { name: "Actions for Barbell curl" });
    const choose = async (at: number, item: string) => {
      const button = actions()[at];
      if (!button) throw new Error("No such step");
      await chooseIn(button, item);
    };
    await cardOf(canvas, "1 Barbell curl");
    await choose(0, "Duplicate");
    await choose(0, "Remove");
    await press(canvas, "Save");
    await expect(await canvas.findByText("Saving changes…")).toBeVisible();
    await choose(0, "Duplicate");
    await status(canvas, "Unsaved changes");
    await save(canvas);
    const [copy, copyOfIt] = saves.last().steps;
    await expect(copy).not.toHaveProperty("copiedFrom");
    await expect(copyOfIt).toMatchObject({ copiedFrom: copy?.id });
    const again = await cardOf(canvas, "2 Barbell curl");
    await expect(again.getByRole("textbox", { name: "Setting" })).toHaveValue("Blue band");
  },
});
