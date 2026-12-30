/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The states board (73) on the real page, one story per state, then what no
// board draws: open menus, a long description, the save-or-discard question, the toasts, the
// steps between boards, and a real phone's width with today's rail. A pressed row can't be shot:
// `:active` needs a held pointer.
import { expect, screen, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { PrototypeApp } from "./app.tsx";
import {
  all,
  board,
  button,
  choose,
  click,
  dialog,
  handlers,
  heading,
  list,
  nameField,
  order,
  parameters,
  type Play,
  says,
  status,
  story,
  tabTo,
  WAIT,
} from "./stories-kit.tsx";

const meta = preview.meta({
  title: "Prototype/Routine Groups Admin States",
  component: PrototypeApp,
  parameters,
  args: { path: list, init: {} },
  beforeEach: ({ msw }) => {
    msw.use(...handlers());
  },
});

const hover =
  (find: () => Promise<Element>): Play =>
  async () => {
    const el = await find();
    await hoverForShot(el);
    await expect(el).toHaveAttribute("data-shoot-hover");
  };
const focus =
  (find: () => Promise<HTMLElement>): Play =>
  async () => {
    await tabTo(await find());
  };
const rename = async (name: string) => {
  const field = await nameField();
  await userEvent.clear(field);
  if (name) await userEvent.type(field, name);
};
const row = async (name: string) => (await button(name)).closest("tr, li") as HTMLElement;

// ---------- board 73

export const RowHover = meta.story(
  board(
    { board: "73-states" },
    list,
    {},
    1440,
    hover(() => row("Three-day full body")),
  ),
);
export const RowFocus = meta.story(
  board(
    { board: "73-states" },
    list,
    {},
    1440,
    focus(() => button("Three-day full body")),
  ),
);
export const HandleHover = meta.story(
  board(
    { board: "73-states" },
    "f",
    {},
    1440,
    hover(() => button("Reorder Full body one")),
  ),
);
export const HandleFocus = meta.story(
  board(
    { board: "73-states" },
    "f",
    {},
    1440,
    focus(() => button("Reorder Full body one")),
  ),
);
const byKeyboard: Play = async () => {
  await tabTo(await button("Reorder Full body one"));
  await userEvent.keyboard(" {ArrowDown}");
  await order("f2", "f1", "f3")();
  await expect(await button("Reorder Full body one")).toHaveAttribute("aria-pressed", "true");
  await expect(await button("Reorder Full body one")).toHaveFocus();
};
export const PickedUpByKeyboard = meta.story(
  board({ board: "73-states" }, "f", {}, 1440, byKeyboard),
);
export const AddHover = meta.story(
  board(
    { board: "73-states" },
    "f",
    { side: "lib" },
    1440,
    hover(() => button("Add Core basics")),
  ),
);
export const AddFocus = meta.story(
  board(
    { board: "73-states" },
    "f",
    { side: "lib" },
    1440,
    focus(() => button("Add Core basics")),
  ),
);
export const NameHover = meta.story(board({ board: "73-states" }, "f", {}, 1440, hover(nameField)));
export const NameFocus = meta.story(board({ board: "73-states" }, "f", {}, 1440, focus(nameField)));
export const NameEmpty = meta.story(
  board({ board: "73-states" }, "f", {}, 1440, async () => {
    await rename("");
    await click("Save");
    await says("Name the group to save it.")();
  }),
);
export const NameTooLong = meta.story(
  board({ board: "73-states" }, "f", {}, 1440, async () => {
    await rename(
      "Full strength, conditioning, running and mobility rotation for experienced lifters and runners",
    );
    await click("Save");
    await says("Use 80 characters or fewer.")();
  }),
);
export const NameTaken = meta.story(
  board({ board: "73-states" }, "ul", {}, 1440, async () => {
    await rename("three-day full body");
    await click("Save");
    await says("Another group has this name.")();
  }),
);
export const OneLeftAfterRetiring = meta.story(
  board(
    { board: "73-states" },
    "mb",
    { add: ["u2"] },
    1440,
    status("Hidden from users", "Requires at least 2 routines. Upper body two is retired."),
  ),
);
export const Unsaved = meta.story(
  board({ board: "73-states" }, "f", { add: ["cc"] }, 1440, says("Unsaved changes")),
);
const removed: Play = async () => {
  await choose("Actions for Full body two", "Remove from group");
  await order("f1", "f3")();
  await says(/^Full body two removed/)();
};
export const Removed = meta.story(board({ board: "73-states" }, "f", {}, 1440, removed));
export const Saving = meta.story(
  board({ board: "73-states" }, "f", { add: ["cc"], nextSave: "hold" }, 1440, async () => {
    await click("Save");
    await expect(await button("Saving…")).toBeDisabled();
  }),
);
const saved: Play = async () => {
  await click("Save");
  await says("Group saved")();
  await expect(await button("Save")).toBeDisabled();
};
export const Saved = meta.story(board({ board: "73-states" }, "f", { add: ["cc"] }, 1440, saved));
export const SaveFailed = meta.story(
  board({ board: "73-states" }, "f", { add: ["cc"], nextSave: "save" }, 1440, async () => {
    await click("Save");
    await says("The group wasn’t saved. Check your connection and try again.")();
    await expect(await button("Try again")).toBeEnabled();
  }),
);

// ---------- not drawn

export const GroupMenu = meta.story(
  story("f", {}, 1440, async () => {
    await click("Actions for this group");
    await expect(await screen.findByRole("menuitem", { name: "Retire" }, WAIT)).toBeVisible();
  }),
);
export const RoutineMenu = meta.story(
  story("f", {}, 1440, async () => {
    await click("Actions for Full body two");
    await expect(await screen.findByRole("menuitem", { name: "Move up" }, WAIT)).toBeVisible();
    await expect(screen.getByRole("menuitem", { name: "Remove from group" })).toBeVisible();
  }),
);
export const LongDescription = meta.story(
  story("f", {}, 1440, async () => {
    const field = await screen.findByRole("textbox", { name: "Description" }, WAIT);
    await userEvent.click(field);
    await userEvent.paste(" It repeats itself to run past the limit.".repeat(8));
    await click("Save");
    await says("Use 300 characters or fewer.")();
  }),
);
const askFirst = dialog("Save your changes first?", "alertdialog");
export const RetireUnsaved = meta.story(
  story("f", { add: ["cc"] }, 1440, async () => {
    await choose("Actions for this group", "Retire");
    await askFirst();
  }),
);
export const RestoreUnsaved = meta.story(
  story("sh", { add: ["cc"] }, 1440, async () => {
    await click("Restore");
    await askFirst();
  }),
);

// ---------- the steps between boards

export const SaveThenRetire = meta.story(
  story("f", { add: ["cc"] }, 1440, async () => {
    await choose("Actions for this group", "Retire");
    await askFirst();
    await click("Save changes");
    await dialog("Retire Three-day full body?", "alertdialog")();
    await click("Retire");
    await says("Routine group retired")();
    await expect(await button("Restore")).toBeVisible();
    await order("f1", "f2", "f3", "cc")();
  }),
);
export const Restored = meta.story(
  story("sh", {}, 1440, async () => {
    await click("Restore");
    await says("Routine group restored", "Visible to users")();
  }),
);
export const UndoRemoval = meta.story(
  story("f", {}, 1440, async () => {
    await removed();
    await click("Undo");
    await order("f1", "f2", "f3")();
    await expect(await button("Save")).toBeDisabled();
  }),
);
export const MoveCancelled = meta.story(
  story("f", {}, 1440, async () => {
    await byKeyboard();
    await userEvent.keyboard("{Escape}");
    await order("f1", "f2", "f3")();
    await expect(await button("Reorder Full body one")).toHaveAttribute("aria-pressed", "false");
  }),
);
export const PointerDrag = meta.story(
  story("f", {}, 1440, async () => {
    const grip = await button("Reorder Full body one");
    const target = (await button("Reorder Full body three")).getBoundingClientRect();
    const from = grip.getBoundingClientRect();
    await userEvent.pointer([
      { keys: "[MouseLeft>]", target: grip, coords: { clientX: from.x, clientY: from.y } },
      { target: grip, coords: { clientX: from.x, clientY: target.bottom + 20 } },
      { keys: "[/MouseLeft]", target: grip },
    ]);
    await order("f2", "f3", "f1")();
    await says(/^Full body one moved to position 3/)();
  }),
);
export const PreviewAndBack = meta.story(
  story("f", { side: "lib" }, 1440, async () => {
    const search = await screen.findByRole("searchbox", { name: "Search routines" }, WAIT);
    await userEvent.type(search, "core");
    await click("Core basics");
    await heading("Core basics")();
    await click("Add to group");
    await click("Routine library");
    await expect(
      await screen.findByRole("searchbox", { name: "Search routines" }, WAIT),
    ).toHaveValue("core");
    await waitFor(() => expect(document.activeElement?.id).toBe("lib-wr"));
    await order("f1", "f2", "f3", "wr")();
  }),
);
export const PhonePreviewAndBack = meta.story(
  story("f", { side: "lib" }, 390, async () => {
    await click("Core basics");
    await dialog("Core basics")();
    await click("Close");
    await dialog("Routine library")();
    await waitFor(() => expect(document.activeElement?.id).toBe("lib-wr"));
  }),
);
export const ExplanationCloses = meta.story(
  story(list, {}, 1440, async () => {
    const info = await button("Muscle information for Running routines");
    await tabTo(info);
    await expect(await screen.findByRole("tooltip", {}, WAIT)).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    await expect(info).toHaveAccessibleDescription(/^Muscles not specified: First runs/);
  }),
);
export const CreateAndReturn = meta.story(
  story(list, {}, 1440, async () => {
    await click("New group");
    await userEvent.type(await nameField(), "Core week");
    await click("Add Core basics");
    await click("Add Back and core");
    await status("Visible after saving", "Both routines are ready to use.")();
    await saved();
    await status("Visible to users", "Both routines are ready to use.")();
    await userEvent.click(screen.getByRole("link", { name: "Routine groups" }));
    await expect(await button("Core week")).toBeVisible();
  }),
);

// ---------- a real phone's width, rail included

const listed: Play = async () => {
  await expect(await button("Three-day full body")).toBeVisible();
};
const noSideways: Play = async () => {
  const main = document.getElementById("main");
  await expect(main?.scrollWidth).toBe(main?.clientWidth);
};
export const List390 = meta.story(story(list, {}, 390, all(listed, noSideways)));
export const List320 = meta.story(story(list, {}, 320, all(listed, noSideways)));
const edit = all(order("mx", "x", "cc"), noSideways);
export const Edit390 = meta.story(story("mc", {}, 390, edit));
export const Edit320 = meta.story(story("mc", {}, 320, edit));
export const PhoneCoverageOpen = meta.story(
  story("mc", {}, 486, async () => {
    await userEvent.click(await screen.findByText("Primary muscle coverage", {}, WAIT));
    await says("Primary, counted", "Muscle information is incomplete")();
  }),
);
