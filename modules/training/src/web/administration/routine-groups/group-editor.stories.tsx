import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import {
  type Canvas,
  DESKTOP,
  FRAME,
  PHONE,
  SMALL_PHONE,
} from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  addRoutine,
  editorOf,
  groupsApi,
  menuOf,
  nameField,
  NEW_GROUP,
  routinesShown,
} from "./routine-groups.fixtures.tsx";
import { GROUP, ROUTINE } from "./story-groups.fixtures.ts";

// A group on its own page: what it holds, and what it says of whether users see it.

const meta = preview.meta({
  title: "Training/Administration/Routine group editor",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

const SOME_NOT_READY = [
  ROUTINE.upperBodyStrength,
  { ...ROUTINE.trunkStability, ready: false },
  ROUTINE.lowerBodyTwo,
];

const TABLET = { viewport: { value: "w820" } } as const;
const WIDE = { viewport: { value: "w1920" } } as const;

/** Its one status: the title, and why. */
const says = async (canvas: Canvas, title: string, why: string) => {
  await expect(await canvas.findByText(title)).toBeVisible();
  await expect(canvas.getByText(why)).toBeVisible();
};

export const Edit = meta.story({
  parameters: { board: "11-edit" },
  play: async ({ canvas }) => {
    await expect(await nameField(canvas)).toHaveValue("Three-day full body");
    await expect(canvas.getByRole("combobox", { name: "Level" })).toHaveDisplayValue("Beginner");
    await expect(canvas.getByRole("textbox", { name: "Description" })).toHaveValue(
      GROUP.threeDayFullBody.description,
    );
    await expect(routinesShown(canvas)).toEqual([
      "Full body one",
      "Full body two",
      "Full body three",
    ]);
    await says(canvas, "Visible to users", "All 3 routines are ready to use.");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent("Edit group");
  },
});
export const PhoneEdit = meta.story({
  ...Edit.input,
  parameters: { board: "12-phone-edit" },
  globals: PHONE,
});
export const TabletEdit = meta.story({
  ...Edit.input,
  parameters: { board: "68-820-edit" },
  globals: TABLET,
});
export const WideEdit = meta.story({
  ...Edit.input,
  parameters: { board: "72-wide" },
  globals: WIDE,
});
export const SmallPhoneEdit = meta.story({
  args: { at: editorOf(GROUP.mixedConditioning) },
  parameters: { board: "71-320-edit" },
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    await says(canvas, "Visible to users", "All 3 routines are ready to use.");
    await expect(canvas.getAllByText(/Some muscles not specified/)[0]).toBeVisible();
  },
});

export const Twelve = meta.story({
  args: { at: editorOf(GROUP.fullRotation) },
  parameters: { board: "21-twelve" },
  play: async ({ canvas }) => {
    await says(canvas, "Visible to users", "All 12 routines are ready to use.");
    await expect(routinesShown(canvas)).toHaveLength(12);
  },
});
export const PhoneTwelve = meta.story({
  ...Twelve.input,
  parameters: { board: "22-phone-twelve" },
  globals: PHONE,
});

const LONG_NAME = "Full strength, conditioning and mobility rotation for experienced lifters";
const LONG = {
  ...GROUP.fullRotation,
  description:
    "Twelve routines for four weeks of varied training, from heavy barbell days to easy runs.\n\nStart anywhere: each one stands alone. Leave a day between two routines that work the same muscles.",
};
export const LongName = meta.story({
  args: { at: editorOf(LONG) },
  parameters: { board: "31-long" },
  beforeEach: ({ msw }) => msw.use(...groupsApi({ groups: [LONG] })),
  play: async ({ canvas }) => {
    const field = await nameField(canvas);
    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste(LONG_NAME);
    await expect(field).toHaveValue(LONG_NAME);
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
    field.blur();
    await expect(canvas.queryByText(/characters or fewer/)).toBeNull();
  },
});
export const PhoneLongName = meta.story({
  ...LongName.input,
  parameters: { board: "32-phone-long" },
  globals: PHONE,
});

export const New = meta.story({
  args: { at: NEW_GROUP },
  parameters: { board: "27-new" },
  play: async ({ canvas }) => {
    await expect(await nameField(canvas)).toHaveValue("");
    await says(canvas, "Hidden after saving", "Requires at least 2 routines.");
    await expect(
      canvas.getByText("No routines yet. Add them from the routine library."),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Actions for this group" })).toBeNull();
  },
});
export const PhoneNew = meta.story({
  ...New.input,
  parameters: { board: "28-phone-new" },
  globals: PHONE,
});
export const NewRefused = meta.story({
  args: { at: NEW_GROUP },
  parameters: { board: "29-new-errors" },
  play: async ({ canvas }) => {
    await userEvent.selectOptions(
      await canvas.findByRole("combobox", { name: "Level" }),
      "Beginner",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("Name the group to save it.")).toBeVisible();
    await expect(canvas.getByText("Add at least one routine to save this group.")).toBeVisible();
    await waitFor(async () => expect(await nameField(canvas)).toHaveFocus());
  },
});
export const PhoneNewRefused = meta.story({
  ...NewRefused.input,
  parameters: { board: "30-phone-new-errors" },
  globals: PHONE,
});

export const NotReady = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerRotation) },
  parameters: { board: "33-not-ready" },
  play: async ({ canvas }) => {
    await says(canvas, "Hidden from users", "Lower body two is not ready to use.");
    const { href } = await canvas.findByRole<HTMLAnchorElement>("link", { name: "Lower body two" });
    await expect(canvas.getByRole("link", { name: "Review routine" })).toHaveProperty("href", href);
    await expect(canvas.getByText(/Hides this group/)).toBeVisible();
    await expect(canvas.getByText(/Users don't see it/)).toBeVisible();
  },
});
export const PhoneNotReady = meta.story({
  ...NotReady.input,
  parameters: { board: "34-phone-not-ready" },
  globals: PHONE,
});

export const RetiredInIt = meta.story({
  args: { at: editorOf(GROUP.strengthBasics) },
  parameters: { board: "37-retired-in" },
  play: async ({ canvas }) =>
    says(
      canvas,
      "Visible to users",
      "Users see Full body one and Upper body strength. Upper body two is retired.",
    ),
});
export const PhoneRetiredInIt = meta.story({
  ...RetiredInIt.input,
  parameters: { board: "38-phone-retired-in" },
  globals: PHONE,
});

// The last routine can't be taken out, and says why.
export const One = meta.story({
  args: { at: editorOf(GROUP.mobility) },
  parameters: { board: "39-one" },
  play: async ({ canvas }) => {
    await says(canvas, "Hidden from users", "Requires at least 2 routines.");
    await expect(canvas.getByText(/A group keeps at least one routine/)).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /^Actions for Hip/ })).toBeNull();
  },
});
export const PhoneOne = meta.story({
  ...One.input,
  parameters: { board: "40-phone-one" },
  globals: PHONE,
});

export const AllRetired = meta.story({
  args: { at: editorOf(GROUP.barbellBasics) },
  parameters: { board: "41-all-retired" },
  play: async ({ canvas }) => says(canvas, "Hidden from users", "All routines are retired."),
});
export const PhoneAllRetired = meta.story({
  ...AllRetired.input,
  parameters: { board: "42-phone-all-retired" },
  globals: PHONE,
});

export const RetiredGroup = meta.story({
  args: { at: editorOf(GROUP.shortOnTime) },
  parameters: { board: "43-retired-group" },
  play: async ({ canvas }) => {
    await says(canvas, "Hidden from users", "This group is retired. Restore it to list it again.");
    await expect(canvas.getByRole("button", { name: "Restore" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Actions for this group" })).toBeNull();
  },
});
export const PhoneRetiredGroup = meta.story({
  ...RetiredGroup.input,
  parameters: { board: "44-phone-retired-group" },
  globals: PHONE,
});

// Saving is mentioned only where it changes what users see.
export const SavingHidesIt = meta.story({
  parameters: { board: "47-will-hide" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Lower body two");
    await says(canvas, "Visible now, hidden after saving", "Lower body two is not ready to use.");
    await waitFor(() => expect(canvas.getByRole("link", { name: "Lower body two" })).toHaveFocus());
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
  },
});
export const PhoneSavingHidesIt = meta.story({
  ...SavingHidesIt.input,
  parameters: { board: "48-phone-will-hide" },
  globals: PHONE,
});
export const SavingShowsIt = meta.story({
  args: { at: editorOf(GROUP.mobility) },
  parameters: { board: "49-will-show" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "Back and core");
    await says(canvas, "Hidden now, visible after saving", "Both routines are ready to use.");
    await expect(canvas.queryByText(/A group keeps at least one routine/)).toBeNull();
  },
});
export const PhoneSavingShowsIt = meta.story({
  ...SavingShowsIt.input,
  parameters: { board: "50-phone-will-show" },
  globals: PHONE,
});

export const Gone = meta.story({
  args: { at: editorOf({ id: "01963d40-0000-7000-8000-000000000999" }) },
  parameters: { board: "65-gone" },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "This group isn't available" }),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Go to Routine groups" })).toBeVisible();
  },
});
export const PhoneGone = meta.story({
  ...Gone.input,
  parameters: { board: "66-phone-gone" },
  globals: PHONE,
});

// Every routine but the retired and those in it can be added; one not ready is marked.
export const AddRoutines = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add routines" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Add routines" }));
    await expect(dialog.getByRole("button", { name: "Add Core basics" })).toBeVisible();
    await expect(dialog.queryByRole("button", { name: "Add Full body one" })).toBeNull();
    await expect(dialog.queryByRole("button", { name: "Add Press day" })).toBeNull();
    await expect(dialog.getAllByText("Not ready")).toHaveLength(1);
  },
});
export const PhoneAddRoutines = meta.story({ ...AddRoutines.input, globals: PHONE });

export const RoutineMenu = meta.story({
  play: async ({ canvas }) => {
    const menu = await menuOf(canvas, "Full body two");
    await expect(menu.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Move up",
      "Move down",
      "Remove from group",
    ]);
  },
});
export const FirstRoutineMenu = meta.story({
  play: async ({ canvas }) => {
    const first = await menuOf(canvas, "Full body one");
    await expect(first.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Move down",
      "Remove from group",
    ]);
  },
});
// Each routine to put right is a link of its own, as none stands for the rest.
export const SeveralNotReady = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerRotation) },
  beforeEach: ({ msw }) =>
    msw.use(
      ...groupsApi({
        groups: [{ ...GROUP.upperAndLowerRotation, routines: SOME_NOT_READY }],
        routines: SOME_NOT_READY,
      }),
    ),
  play: async ({ canvas }) => {
    const status = within(
      (await canvas.findByText("Hidden from users")).closest("[role=status]") ?? document.body,
    );
    await expect(status.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Trunk stability with loaded carries and anti-rotation holds",
      "Lower body two",
    ]);
    await expect(status.queryByRole("link", { name: "Review routine" })).toBeNull();
  },
});
export const PhoneSeveralNotReady = meta.story({ ...SeveralNotReady.input, globals: PHONE });
export const EndsOfTheList = meta.story({
  play: async ({ canvas }) => {
    const first = await menuOf(canvas, "Full body one");
    await expect(first.queryByRole("menuitem", { name: "Move up" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    const last = await menuOf(canvas, "Full body three");
    await expect(last.queryByRole("menuitem", { name: "Move down" })).toBeNull();
  },
});
export const PhoneRoutineMenu = meta.story({ ...RoutineMenu.input, globals: PHONE });
