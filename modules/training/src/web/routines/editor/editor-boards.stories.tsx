import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { NEW_ROUTINE_PATH } from "../../paths.ts";
import { DESKTOP, FRAME, PHONE } from "../routines-page.fixtures.tsx";
import {
  EMPTY,
  IMPERIAL,
  INCOMPLETE,
  LONG_NAMES,
  PUSH_UPS,
  SUPERSET,
} from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  retype,
} from "./routine-editor.fixtures.tsx";

// The routine editor as the approved boards draw it, each in the state its board shows.

const meta = preview.meta({
  title: "Training/Routine editor/Boards",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([SUPERSET, PUSH_UPS, EMPTY, INCOMPLETE, LONG_NAMES, IMPERIAL]));
  },
});

const press = async (canvas: Canvas, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));

/** Changes something small, so the save bar says so, without moving what the board draws. */
const makeUnsaved = async (canvas: Canvas) => {
  const level = await canvas.findByRole("combobox", { name: "Level" });
  await userEvent.selectOptions(level, "Beginner");
  await expect(level).toHaveValue("beginner");
  await expect(canvas.getByText("Unsaved changes")).toBeVisible();
};

/** The back squat's sets, open to edit. */
const openSets = async (canvas: Canvas) => {
  const squat = await cardOf(canvas, /Barbell back squat/);
  await press(squat, "Edit sets");
  await expect(squat.getByRole("button", { name: "Done" })).toBeVisible();
  await makeUnsaved(canvas);
};

export const Main = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "01-main" },
  play: async ({ canvas }) => {
    await openSets(canvas);
    await press(canvas, "Exercise");
    await expect(await canvas.findByText("140 exercises")).toBeVisible();
  },
});

export const Strength390 = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "02-strength-390" },
  globals: PHONE,
  play: async ({ canvas }) => openSets(canvas),
});

export const Strength320 = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "40-strength-320" },
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => openSets(canvas),
});

// The save bar stays in view under a routine taller than the window.
const barInView = async (canvas: Canvas) => {
  await openSets(canvas);
  const { bottom } = canvas.getByRole("button", { name: "Save" }).getBoundingClientRect();
  await expect(bottom).toBeLessThanOrEqual(window.innerHeight);
};

export const Laptop = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "36-laptop" },
  play: async ({ canvas }) => {
    await barInView(canvas);
    await press(canvas, "Exercise");
    await expect(await canvas.findByText("140 exercises")).toBeVisible();
  },
});

export const PhonePinned = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "37-phone-pinned-390" },
  globals: PHONE,
  play: async ({ canvas }) => barInView(canvas),
});

// On a tablet the page is one column, and the library opens over it.
export const Tablet = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "38-tablet" },
  globals: { viewport: { value: "w1024" } },
  play: async ({ canvas }) => {
    await barInView(canvas);
    await expect(canvas.queryByRole("complementary", { name: "Exercise library" })).toBeNull();
  },
});

const empty = async (canvas: Canvas) => {
  await expect(await canvas.findByRole("heading", { name: "No steps yet" })).toBeVisible();
  await userEvent.type(canvas.getByRole("textbox", { name: "Routine name" }), "Leg day");
  await userEvent.tab();
  await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
};

export const Empty = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  parameters: { board: "11-empty" },
  play: async ({ canvas }) => {
    await empty(canvas);
    await expect(await canvas.findByText("140 exercises")).toBeVisible();
  },
});

export const EmptyPhone = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  parameters: { board: "12-empty-390" },
  globals: PHONE,
  play: async ({ canvas }) => empty(canvas),
});

const incomplete = async (canvas: Canvas) => {
  await expect(await canvas.findByText("Not ready to use yet")).toBeVisible();
  for (const name of ["Add an exercise to series 1", "Write the instruction"]) {
    await expect(canvas.getByRole("link", { name })).toBeVisible();
  }
};

export const Incomplete = meta.story({
  args: { at: INCOMPLETE },
  parameters: { board: "13-incomplete" },
  play: async ({ canvas }) => incomplete(canvas),
});

export const IncompletePhone = meta.story({
  args: { at: INCOMPLETE },
  parameters: { board: "14-incomplete-390" },
  globals: PHONE,
  play: async ({ canvas }) => incomplete(canvas),
});

const longNames = async (canvas: Canvas) => {
  const shoulders = await cardOf(canvas, /^1 Half-kneeling/);
  await press(shoulders, "Edit sets");
  await expect(shoulders.getByText("Anchor the band at shoulder height.")).toBeVisible();
  // An instruction has the row's width, under its label.
  const [label, words] = [canvas.getByText("Instruction"), canvas.getByText(/^If your shoulder/)];
  if (window.innerWidth < 640) {
    await expect(words.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      label.getBoundingClientRect().bottom,
    );
  }
  // Nothing runs off the page's side, however long its name.
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
};

export const LongNames = meta.story({
  args: { at: LONG_NAMES },
  parameters: { board: "17-long-names" },
  play: async ({ canvas }) => longNames(canvas),
});

export const LongNamesPhone = meta.story({
  args: { at: LONG_NAMES },
  parameters: { board: "18-long-names-390" },
  globals: PHONE,
  play: async ({ canvas }) => longNames(canvas),
});

const reorder = async (canvas: Canvas) => {
  const actions = { name: "Actions for Push-up" };
  // Moved and back, so it is marked in the place the board draws it.
  await chooseIn(await canvas.findByRole("button", actions), "Move down");
  await chooseIn(canvas.getByRole("button", actions), "Move up");
  await userEvent.click(canvas.getByRole("button", actions));
  const menu = within(await within(document.body).findByRole("menu"));
  await expect(menu.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    "Move up",
    "Move down",
    "Add exercise after",
    "Duplicate",
    "Remove",
  ]);
  await userEvent.keyboard("{ArrowDown}");
  await expect(menu.getByRole("menuitem", { name: "Move up" })).toHaveFocus();
};

export const Reorder = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "26-reorder" },
  play: async ({ canvas }) => reorder(canvas),
});

export const ReorderPhone = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "27-reorder-390" },
  globals: PHONE,
  play: async ({ canvas }) => reorder(canvas),
});

const invalid = async (canvas: Canvas) => {
  await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "");
  await retype(canvas.getByRole("textbox", { name: "Recovery between sets" }), "1:75");
  await expect(canvas.getByText("Name the routine to save it.")).toBeVisible();
  await expect(canvas.getByText("Enter a time like 1:30 or 2–3 min.")).toBeVisible();
  const recovery = canvas.getByRole("textbox", { name: "Recovery between sets" });
  await expect(recovery).toHaveValue("1:75");
  // What is wrong with it is said under it.
  const box = recovery.getBoundingClientRect();
  const message = canvas.getByText("Enter a time like 1:30 or 2–3 min.").getBoundingClientRect();
  await expect(message.top).toBeGreaterThanOrEqual(box.bottom);
  await expect(Math.abs(message.left - box.left)).toBeLessThan(1);
};

export const Invalid = meta.story({
  args: { at: PUSH_UPS },
  parameters: { board: "32-invalid" },
  play: async ({ canvas }) => invalid(canvas),
});

export const InvalidPhone = meta.story({
  args: { at: PUSH_UPS },
  parameters: { board: "33-invalid-390" },
  globals: PHONE,
  play: async ({ canvas }) => invalid(canvas),
});

export const SaveBar = meta.story({
  args: { at: PUSH_UPS },
  parameters: { board: "34-save-bar" },
  play: async ({ canvas }) => makeUnsaved(canvas),
});

export const SaveBarPhone = meta.story({
  args: { at: PUSH_UPS },
  parameters: { board: "35-save-bar-390" },
  globals: PHONE,
  play: async ({ canvas }) => makeUnsaved(canvas),
});

const imperial = async (canvas: Canvas) => {
  const squat = await cardOf(canvas, /Goblet squat/);
  await expect(squat.getByRole("textbox", { name: "Load (lb)" })).toHaveValue("35");
};

export const Imperial = meta.story({
  args: { at: IMPERIAL },
  parameters: { board: "41-imperial" },
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([IMPERIAL], { unitSystem: "imperial" }));
  },
  play: async ({ canvas }) => imperial(canvas),
});

export const ImperialPhone = meta.story({
  args: { at: IMPERIAL },
  parameters: { board: "42-imperial-390" },
  globals: PHONE,
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([IMPERIAL], { unitSystem: "imperial" }));
  },
  play: async ({ canvas }) => imperial(canvas),
});

export const Undo = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "47-undo" },
  play: async ({ canvas }) => {
    await chooseIn(await canvas.findByRole("button", { name: "Actions for Push-up" }), "Move up");
    await expect(await canvas.findByText("Push-up moved up")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeVisible();
  },
});

export const UndoPhone = meta.story({
  args: { at: SUPERSET },
  parameters: { board: "48-undo-390" },
  globals: PHONE,
  play: async ({ canvas }) => {
    await chooseIn(await canvas.findByRole("button", { name: "Actions for Push-up" }), "Remove");
    await expect(await canvas.findByText("Push-up removed")).toBeVisible();
    await expect(canvas.queryByRole("region", { name: /Push-up/ })).toBeNull();
  },
});

export const DiscardConfirm = meta.story({
  args: { at: PUSH_UPS },
  parameters: { board: "49-discard-confirm-390" },
  globals: PHONE,
  play: async ({ canvas }) => {
    await makeUnsaved(canvas);
    await press(canvas, "Discard");
    const dialog = await within(document.body).findByRole("alertdialog");
    await waitFor(() => expect(within(dialog).getByText("Discard unsaved changes?")).toBeVisible());
  },
});
