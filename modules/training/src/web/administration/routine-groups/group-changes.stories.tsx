import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../../.storybook/shoot-hover.ts";
import {
  type Canvas,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  PHONE,
  type StoryRouter,
} from "../../routines/routines-page.fixtures.tsx";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  addRoutine,
  editorOf,
  groupsApi,
  menuOf,
  nameField,
  NEW_GROUP,
  previewOf,
  routinesShown,
} from "./routine-groups.fixtures.tsx";
import { GROUP, ROUTINE } from "./story-groups.fixtures.ts";

// Changing a group's draft: its order, its name, undoing, discarding and leaving.

let router: StoryRouter | undefined;

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Changes",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: {
    at: editorOf(GROUP.threeDayFullBody),
    isUnderHeader: true,
    onRouter: (created) => {
      router = created;
    },
  },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

const ORDER = ["Full body one", "Full body two", "Full body three"];
const button = (canvas: Canvas, name: string) => canvas.getByRole("button", { name });
const choose = async (canvas: Canvas, routine: string, item: string) =>
  userEvent.click((await menuOf(canvas, routine)).getByRole("menuitem", { name: item }));
const rename = async (canvas: Canvas, name: string) => {
  const field = await nameField(canvas);
  await userEvent.clear(field);
  if (name !== "") await userEvent.type(field, name);
};

// Moving says where to, keeps focus on the routine's menu, and is taken back by Undo.
export const Moves = meta.story({
  play: async ({ canvas }) => {
    await choose(canvas, "Full body one", "Move down");
    await expect(routinesShown(canvas)).toEqual([
      "Full body two",
      "Full body one",
      "Full body three",
    ]);
    await expect(canvas.getByText(/^Full body one moved to position 2/)).toBeVisible();
    await waitFor(() => expect(button(canvas, "Actions for Full body one")).toHaveFocus());
    await choose(canvas, "Full body one", "Move down");
    await expect(canvas.getByText(/^Full body one moved to position 3/)).toBeVisible();
    // Undo takes back the last move only.
    await userEvent.click(button(canvas, "Undo"));
    await expect(routinesShown(canvas)).toEqual([
      "Full body two",
      "Full body one",
      "Full body three",
    ]);
    await waitFor(() => expect(button(canvas, "Full body one")).toHaveFocus());
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();
    await choose(canvas, "Full body one", "Move up");
    await expect(routinesShown(canvas)).toEqual(ORDER);
    // Back as it was saved, so there is nothing to save, whatever Undo offers.
    await expect(button(canvas, "Save")).toBeDisabled();
  },
});

export const Removed = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    await choose(canvas, "Full body two", "Remove from group");
    await expect(routinesShown(canvas)).toEqual(["Full body one", "Full body three"]);
    await expect(canvas.getByText(/^Full body two removed/)).toBeVisible();
    // Its menu went with it: focus goes to the routine that took its place.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Full body three" })).toHaveFocus(),
    );
  },
});
export const PhoneRemoved = meta.story({
  ...Removed.input,
  parameters: {},
  globals: PHONE,
});
export const RemovedThenPutBack = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await Removed.input.play?.(context);
    await userEvent.click(button(canvas, "Undo"));
    await expect(routinesShown(canvas)).toEqual(ORDER);
    await waitFor(() => expect(button(canvas, "Full body two")).toHaveFocus());
    await choose(canvas, "Full body two", "Remove from group");
    // Changing anything else keeps the removal.
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Level" }), "Advanced");
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
  },
});
// Down to its last, a stored group keeps it. A new one, with nothing stored yet, can be emptied.
export const KeepsItsLast = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerSplit) },
  play: async ({ canvas }) => {
    await choose(canvas, "Upper body strength", "Remove from group");
    await expect(canvas.getByText(/A group keeps at least one routine/)).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Actions for Lower body strength" }),
    ).toBeNull();
  },
});
export const NewOneCanBeEmptied = meta.story({
  args: { at: NEW_GROUP },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Core basics");
    await choose(canvas, "Core basics", "Remove from group");
    await expect(canvas.getByText(/^No routines yet/)).toBeVisible();
    await waitFor(() => expect(button(canvas, "Add routines")).toHaveFocus());
  },
});

export const NameHover = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    const field = await nameField(canvas);
    await hoverForShot(field);
    await expect(field).toHaveAttribute("data-shoot-hover");
  },
});
const below = (canvas: Canvas) =>
  canvas.getByRole("textbox", { name: "Description" }).getBoundingClientRect().top;
// The line thickens on focus without moving what is below it.
export const NameFocus = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    const field = await nameField(canvas);
    const before = below(canvas);
    await focusByKeyboard(field);
    await expect(getComputedStyle(field).borderBottomWidth).toBe("2px");
    await expect(below(canvas)).toBe(before);
  },
});
export const NameEmpty = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    const height = (await nameField(canvas)).offsetHeight;
    await rename(canvas, "");
    await userEvent.click(button(canvas, "Save"));
    await expect(await canvas.findByText("Name the group to save it.")).toBeVisible();
    await waitFor(async () => expect(await nameField(canvas)).toHaveFocus());
    await expect((await nameField(canvas)).offsetHeight).toBe(height);
  },
});
export const NameTooLong = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    await rename(
      canvas,
      "Full strength, conditioning, running and mobility rotation for experienced lifters and runners",
    );
    await expect(await canvas.findByText("Use 80 characters or fewer.")).toBeVisible();
  },
});
export const DescriptionTooLong = meta.story({
  play: async ({ canvas }) => {
    const field = await canvas.findByRole("textbox", { name: "Description" });
    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste("Three routines. ".repeat(20));
    await expect(await canvas.findByText("Use 300 characters or fewer.")).toBeVisible();
    await userEvent.click(button(canvas, "Save"));
    await waitFor(() => expect(field).toHaveFocus());
  },
});
export const Unsaved = meta.story({
  parameters: { board: "73-states" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
    await expect(button(canvas, "Save")).toBeEnabled();
  },
});

// Retired since it was added, one leaves the group with too few.
export const OneLeftAfterRetiring = meta.story({
  args: { at: editorOf(GROUP.mobility) },
  parameters: { board: "73-states" },
  beforeEach: ({ msw }) =>
    msw.use(
      ...groupsApi({
        groups: [
          {
            ...GROUP.mobility,
            routines: [ROUTINE.hipAndShoulderMobility, ROUTINE.upperBodyTwo],
          },
        ],
      }),
    ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Hidden from users")).toBeVisible();
    await expect(
      canvas.getByText("Requires at least 2 routines. Upper body two is retired."),
    ).toBeVisible();
  },
});

export const DiscardAsks = meta.story({
  parameters: { board: "59-discard" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await userEvent.click(button(canvas, "Discard"));
    const dialog = within(
      await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" }),
    );
    await expect(dialog.getByText(/Three-day full body/)).toBeVisible();
    await waitFor(() => expect(dialog.getByRole("button", { name: "Keep editing" })).toHaveFocus());
  },
});
export const PhoneDiscardAsks = meta.story({
  ...DiscardAsks.input,
  parameters: { board: "60-phone-discard" },
  globals: PHONE,
});
export const Discards = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await DiscardAsks.input.play?.(context);
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(routinesShown(canvas)).toEqual(ORDER));
    await expect(button(canvas, "Save")).toBeDisabled();
    await waitFor(async () => expect(await nameField(canvas)).toHaveFocus());
  },
});

export const LeavingAsks = meta.story({
  parameters: { board: "61-leave" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Bodyweight circuit");
    await userEvent.click(canvas.getByRole("link", { name: "Routine groups" }));
    await expect(await screen.findByRole("alertdialog")).toHaveTextContent(/Three-day full body/);
    await expect(router?.state.location.pathname).toBe(editorOf(GROUP.threeDayFullBody));
  },
});
export const PhoneLeavingAsks = meta.story({
  ...LeavingAsks.input,
  parameters: { board: "62-phone-leave" },
  globals: PHONE,
});
export const Leaves = meta.story({
  play: async (context) => {
    await LeavingAsks.input.play?.(context);
    await userEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(ADMINISTRATION_ROUTINE_GROUPS_PATH),
    );
  },
});
// A routine's own page is a way out of the group too.
export const OpeningRoutineAsks = meta.story({
  play: async ({ canvas }) => {
    await choose(canvas, "Full body one", "Move down");
    const opened = await previewOf(canvas, "Full body two");
    await userEvent.click(await opened.findByRole("link", { name: "Open in Routines" }));
    await expect(await screen.findByRole("alertdialog")).toBeVisible();
  },
});
