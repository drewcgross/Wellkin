import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { minutes, seconds } from "../../../seed/routine-steps.ts";
import { DESKTOP, FRAME, PHONE } from "../routines-page.fixtures.tsx";
import { PUSH_UPS, SUPPORTING } from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
} from "./routine-editor.fixtures.tsx";

// Warm-ups, cooldowns, rests and instructions in the routine editor.

const saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Supporting steps",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: PUSH_UPS },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([PUSH_UPS, SUPPORTING], { saves }));
  },
});

const press = async (canvas: Canvas, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));

/** The last row called `name`. */
const rowOf = async (canvas: Canvas, name: string) => {
  const rows = await canvas.findAllByRole("group", { name });
  const last = rows.at(-1);
  if (!last) throw new Error(`No step is called ${name}`);
  return last;
};

// Each is added at the end with its field ready to type in, and Undo takes it away again.
export const AddEach = meta.story({
  play: async ({ canvas }) => {
    for (const [name, typed, shown] of [
      ["Warm-up", "5-10", "5–10 min"],
      ["Cooldown", "75", "75 min"],
      ["Rest", "90", "1:30"],
    ] as const) {
      await press(canvas, name);
      await expect(await canvas.findByText(`${name} added`)).toBeVisible();
      const time = within(await rowOf(canvas, name)).getByRole("textbox", { name });
      await waitFor(() => expect(time).toHaveFocus());
      await expect(time).not.toBeInvalid();
      await userEvent.type(time, typed);
      await userEvent.tab();
      await expect(time).toHaveValue(shown);
    }
    await press(canvas, "Instruction");
    const words = within(await rowOf(canvas, "Instruction")).getByRole("textbox");
    await waitFor(() => expect(words).toHaveFocus());
    await expect(canvas.getByText("Write the instruction, or remove this step.")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Write the instruction" })).toBeVisible();
    await press(canvas, "Undo");
    await expect(canvas.queryByRole("group", { name: "Instruction" })).toBeNull();
    await press(canvas, "Instruction");
    await userEvent.type(
      within(await rowOf(canvas, "Instruction")).getByRole("textbox"),
      "Stretch.",
    );
    await expect(canvas.getByText("Ready to use")).toBeVisible();
    await save(canvas);
    await expect(saves.last().steps.slice(-4)).toMatchObject([
      { kind: "warm_up", time: minutes(5, 10), note: null },
      { kind: "cooldown", time: minutes(75) },
      { kind: "rest", time: seconds(90) },
      { kind: "instruction", text: "Stretch." },
    ]);
  },
});

// A note is added from the menu, and a time that can't be used is listed and stops the save.
export const NoteAndTime = meta.story({
  play: async ({ canvas }) => {
    const row = within(await rowOf(canvas, "Warm-up"));
    await chooseIn(row.getByRole("button", { name: "Actions for Warm-up" }), "Add a note");
    const note = await row.findByRole("textbox", { name: "Warm-up note" });
    await waitFor(() => expect(note).toHaveFocus());
    await userEvent.type(note, "Easy.");
    await userEvent.click(row.getByRole("button", { name: "Actions for Warm-up" }));
    const menu = within(await within(document.body).findByRole("menu"));
    await expect(menu.queryByRole("menuitem", { name: "Add a note" })).toBeNull();
    await userEvent.keyboard("{Escape}");

    const time = row.getByRole("textbox", { name: "Warm-up" });
    await retype(time, "a bit");
    await expect(time).toHaveValue("a bit");
    await expect(time).toBeInvalid();
    await userEvent.click(canvas.getByRole("link", { name: "Fix the time on Warm-up" }));
    await expect(time).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(saves.all).toHaveLength(0);
    // Left empty, nothing is asked for.
    await retype(time, "");
    await expect(canvas.getByText("Ready to use")).toBeVisible();
    await save(canvas);
    await expect(saves.last().steps[0]).toMatchObject({ time: null, note: "Easy." });
  },
});

// A click that leaves the field for a button lands, with what was typed.
export const LeftByAClick = meta.story({
  play: async ({ canvas }) => {
    const time = within(await rowOf(canvas, "Cooldown")).getByRole("textbox", {
      name: "Cooldown",
    });
    await userEvent.clear(time);
    await userEvent.type(time, "8");
    await save(canvas);
    await expect(saves.last().steps.at(-1)).toMatchObject({ time: minutes(8) });
  },
});

// Removing one gives focus to the next step, and Undo puts it back with its note.
export const RemoveAndUndo = meta.story({
  args: { at: SUPPORTING },
  play: async ({ canvas }) => {
    const row = within(await rowOf(canvas, "Warm-up"));
    await chooseIn(row.getByRole("button", { name: "Actions for Warm-up" }), "Remove");
    await waitFor(() => expect(canvas.getByRole("region", { name: "1 Push-up" })).toHaveFocus());
    await press(canvas, "Undo");
    await waitFor(async () => expect(await rowOf(canvas, "Warm-up")).toHaveFocus());
    await expect(canvas.getByRole("textbox", { name: "Warm-up note" })).toHaveValue(
      "Easy on the rowing machine, then two rounds of leg swings.",
    );
  },
});

const fits = async (canvas: Canvas) => {
  await rowOf(canvas, "Instruction");
  for (const row of canvas.getAllByRole("group", {
    name: /^(Warm-up|Rest|Instruction|Cooldown)$/,
  })) {
    const right = row.getBoundingClientRect().right;
    for (const part of row.querySelectorAll("input, textarea, button")) {
      await expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right + 1);
      await expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth + 1);
    }
  }
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

export const Wide = meta.story({
  args: { at: SUPPORTING },
  play: async ({ canvas }) => fits(canvas),
});

export const OnPhone = meta.story({
  args: { at: SUPPORTING },
  globals: PHONE,
  play: async ({ canvas }) => fits(canvas),
});

export const OnNarrowestPhone = meta.story({
  args: { at: SUPPORTING },
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => fits(canvas),
});
