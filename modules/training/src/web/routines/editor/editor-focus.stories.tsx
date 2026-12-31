import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME } from "../routines-page.fixtures.tsx";
import { EMPTY, SUPERSET } from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  retype,
} from "./routine-editor.fixtures.tsx";

// Where focus goes in the routine editor when the button that had it is gone, by keyboard.

const meta = preview.meta({
  title: "Training/Routine editor/Focus",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: SUPERSET },
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([SUPERSET, EMPTY]));
  },
});

const SQUAT = "Actions for Barbell back squat";

/** Presses Undo from the keyboard. */
async function undo(canvas: Canvas) {
  const button = await canvas.findByRole("button", { name: "Undo" });
  button.focus();
  await userEvent.keyboard("{Enter}");
}

const focusIsOn = (canvas: Canvas, name: RegExp) =>
  waitFor(() => expect(canvas.getByRole("region", { name })).toHaveFocus());

// Undo goes to the step it put back, or to the one the copy it took away was made from.
export const AfterUndoOfAStep = meta.story({
  play: async ({ canvas }) => {
    for (const item of ["Move up", "Move down", "Duplicate", "Remove"]) {
      await chooseIn(await canvas.findByRole("button", { name: SQUAT }), item);
      await undo(canvas);
      await focusIsOn(canvas, /Barbell back squat$/);
    }
  },
});

// Undoing a change to one of a step's sets goes to that step.
export const AfterUndoOfASet = meta.story({
  play: async ({ canvas }) => {
    const squat = await cardOf(canvas, /Barbell back squat/);
    await userEvent.click(squat.getByRole("button", { name: "Edit sets" }));
    for (const item of ["Move down", "Duplicate", "Remove set"]) {
      await chooseIn(squat.getByRole("button", { name: "Actions for set 1" }), item);
      await undo(canvas);
      await focusIsOn(canvas, /Barbell back squat$/);
    }
    await userEvent.click(squat.getByRole("button", { name: "Add warm-up set" }));
    await undo(canvas);
    await focusIsOn(canvas, /Barbell back squat$/);
  },
});

// With no step left to go to, it goes to where one is added.
export const AfterUndoOfTheOnlyStep = meta.story({
  args: { at: EMPTY },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add Plank" }));
    await undo(canvas);
    await waitFor(() => expect(canvas.getByRole("button", { name: "Exercise" })).toHaveFocus());
  },
});

// Saving leaves focus at the save bar, on what it says.
export const AfterSave = meta.story({
  play: async ({ canvas }) => {
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Leg day");
    canvas.getByRole("button", { name: "Save" }).focus();
    await userEvent.keyboard("{Enter}");
    await canvas.findByText("Routine saved");
    await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Routine saved$/));
  },
});
