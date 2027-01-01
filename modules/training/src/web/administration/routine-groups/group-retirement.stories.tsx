import { http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure } from "../../exercises-page.fixtures.tsx";
import { body, failingOnce, losingReplies } from "../../routines/routine-actions.fixtures.ts";
import { type Canvas, DESKTOP, FRAME, PHONE } from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  editorOf,
  groupsApi,
  nameField,
  RESTORE_GROUP,
  RETIRE_GROUP,
  type SentGroup,
} from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// Taking a group from users and giving it back, from its editor.

const sent: SentGroup[] = [];

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Retiring",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => {
    sent.length = 0;
    msw.use(...groupsApi({ sent }));
  },
});

const menu = (canvas: Canvas) => canvas.findByRole("button", { name: "Actions for this group" });
const askToRetire = async (canvas: Canvas) => {
  await userEvent.click(await menu(canvas));
  await userEvent.click(await canvas.findByRole("menuitem", { name: "Retire" }));
};
const question = async (name: string) => within(await screen.findByRole("alertdialog", { name }));
const press = async (canvas: Pick<Canvas, "findByRole">, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));

export const GroupMenu = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await menu(canvas));
    await expect(await canvas.findByRole("menuitem", { name: "Retire" })).toBeVisible();
  },
});

export const RetireAsks = meta.story({
  parameters: { board: "57-retire" },
  play: async ({ canvas }) => {
    await askToRetire(canvas);
    const asked = await question("Retire Three-day full body?");
    await expect(
      asked.getByText(
        "Users will no longer see this group. Its routines stay in the catalogue. Restore it to list it again.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(asked.getByRole("button", { name: "Cancel" })).toHaveFocus());
  },
});
export const PhoneRetireAsks = meta.story({
  ...RetireAsks.input,
  parameters: { board: "58-phone-retire" },
  globals: PHONE,
});
export const RetireCancelled = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await RetireAsks.input.play?.(context);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(async () => expect(await menu(canvas)).toHaveFocus());
    await expect(canvas.getByText("Visible to users")).toBeVisible();
  },
});

// Retire gives way to Restore, which takes focus and acts at once.
export const RetiredAndRestored = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await RetireAsks.input.play?.(context);
    await userEvent.click(screen.getByRole("button", { name: "Retire" }));
    await expect(await body().findByText("Routine group retired")).toBeVisible();
    await expect(canvas.getByText("Hidden from users")).toBeVisible();
    const restore = canvas.getByRole("button", { name: "Restore" });
    await waitFor(() => expect(restore).toHaveFocus());
    await userEvent.click(restore);
    await expect(await body().findByText("Routine group restored")).toBeVisible();
    await waitFor(async () => expect(await menu(canvas)).toHaveFocus());
    await expect(canvas.getByText("Visible to users")).toBeVisible();
  },
});

const SAVE_FIRST = "Save your changes first?";
// With unsaved changes, either is settled first: saved, discarded, or left as it was.
export const SaveFirst = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), " plan");
    await askToRetire(canvas);
    const asked = await question(SAVE_FIRST);
    await expect(asked.getByText(/before you retire it/)).toBeVisible();
    await expect(asked.getByRole("button", { name: "Discard changes" })).toBeVisible();
  },
});
export const PhoneSaveFirst = meta.story({ ...SaveFirst.input, globals: PHONE });
export const SavedThenRetired = meta.story({
  play: async (context) => {
    await SaveFirst.input.play?.(context);
    await press(await question(SAVE_FIRST), "Save changes");
    await press(await question("Retire Three-day full body plan?"), "Retire");
    await expect(await body().findByText("Routine group retired")).toBeVisible();
    await expect(sent).toHaveLength(1);
    await waitFor(() =>
      expect(context.canvas.getByRole("button", { name: "Restore" })).toHaveFocus(),
    );
  },
});
export const DiscardedThenRetired = meta.story({
  play: async (context) => {
    await SaveFirst.input.play?.(context);
    await press(await question(SAVE_FIRST), "Discard changes");
    const asked = await question("Retire Three-day full body?");
    await waitFor(() => expect(asked.getByRole("button", { name: "Cancel" })).toHaveFocus());
    await userEvent.click(asked.getByRole("button", { name: "Retire" }));
    await expect(await body().findByText("Routine group retired")).toBeVisible();
    await expect(await nameField(context.canvas)).toHaveValue("Three-day full body");
    await expect(sent).toHaveLength(0);
  },
});
// What can't be saved isn't retired either: the question gives way to what to put right.
export const CannotSaveFirst = meta.story({
  play: async ({ canvas }) => {
    const field = await nameField(canvas);
    await userEvent.clear(field);
    await askToRetire(canvas);
    await press(await question(SAVE_FIRST), "Save changes");
    await expect(await canvas.findByText("Name the group to save it.")).toBeVisible();
    await waitFor(() => expect(field).toHaveFocus());
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});
export const SavedThenRestored = meta.story({
  args: { at: editorOf(GROUP.shortOnTime) },
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), " days");
    await press(canvas, "Restore");
    const asked = await question(SAVE_FIRST);
    await expect(asked.getByText(/before you restore it/)).toBeVisible();
    await press(asked, "Save changes");
    await expect(await body().findByText("Routine group restored")).toBeVisible();
    await expect(sent).toHaveLength(1);
    await expect(await menu(canvas)).toBeVisible();
    await expect(await nameField(canvas)).toHaveValue("Short on time days");
  },
});

export const RestoreFailed = meta.story({
  args: { at: editorOf(GROUP.shortOnTime) },
  play: async ({ canvas, msw }) => {
    msw.use(failingOnce(RESTORE_GROUP, "internal").handler);
    await press(canvas, "Restore");
    const failed = await body().findByText("Couldn't restore this group. Try again.");
    await waitFor(() => expect(failed).toBeVisible());
  },
});
export const PhoneRestoreFailed = meta.story({ ...RestoreFailed.input, globals: PHONE });
// Focus was on the failure's Retry, which goes with it: the group's menu has it instead.
export const RestoreFailedThenRetried = meta.story({
  ...RestoreFailed.input,
  play: async (context) => {
    await RestoreFailed.input.play?.(context);
    await press(body(), "Retry");
    await expect(await body().findByText("Routine group restored")).toBeVisible();
    await waitFor(() => expect(body().queryByText(/^Couldn't restore/)).toBeNull());
    await expect(await menu(context.canvas)).toHaveFocus();
  },
});
export const RetireConflict = meta.story({
  play: async ({ canvas, msw }) => {
    msw.use(http.post(RETIRE_GROUP, () => failure("conflict", 409)));
    await askToRetire(canvas);
    await press(await question("Retire Three-day full body?"), "Retire");
    await waitFor(async () =>
      expect(await body().findByRole("button", { name: "Reload" })).toBeVisible(),
    );
  },
});
/** Waits for what a toast offers, and does it. */
const pressInToast = async (name: string) => {
  await waitFor(async () => expect(await body().findByRole("button", { name })).toBeVisible());
  await press(body(), name);
};

// Changed since it failed, the group asks about the changes first, as it does without a failure.
export const RetryAsksToSave = meta.story({
  ...RestoreFailed.input,
  play: async (context) => {
    const { canvas } = context;
    await RestoreFailed.input.play?.(context);
    await userEvent.type(await nameField(canvas), " days");
    await pressInToast("Retry");
    const asked = await question(SAVE_FIRST);
    await expect(asked.getByText(/before you restore it/)).toBeVisible();
    await press(asked, "Save changes");
    await expect(await body().findByText("Routine group restored")).toBeVisible();
    await expect(await nameField(canvas)).toHaveValue("Short on time days");
    await expect(sent).toHaveLength(1);
  },
});
// Changes made while it was still being asked for are asked about too.
export const ReloadAsksToDiscard = meta.story({
  play: async ({ canvas, msw }) => {
    const answer = Promise.withResolvers<void>();
    msw.use(
      http.post(RETIRE_GROUP, async () => {
        await answer.promise;
        return failure("conflict", 409);
      }),
    );
    await askToRetire(canvas);
    await press(await question("Retire Three-day full body?"), "Retire");
    await userEvent.type(await nameField(canvas), " plan");
    answer.resolve();
    await pressInToast("Reload");
    const asked = await question("Discard unsaved changes?");
    await press(asked, "Keep editing");
    await expect(await nameField(canvas)).toHaveValue("Three-day full body plan");
    // Back to what was being edited when the toast's button was pressed.
    await waitFor(async () => expect(await nameField(canvas)).toHaveFocus());
  },
});
export const ReloadAskedThenDiscarded = meta.story({
  play: async (context) => {
    const { canvas, msw } = context;
    await RetireConflict.input.play?.(context);
    await userEvent.type(await nameField(canvas), " plan");
    msw.use(
      ...groupsApi({ groups: [{ ...GROUP.threeDayFullBody, name: "Changed since", version: 2 }] }),
    );
    await pressInToast("Reload");
    await press(await question("Discard unsaved changes?"), "Discard changes");
    await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Changed since"));
  },
});

// Retired though its reply was lost, it is retired: trying again isn't someone else's change.
export const RetireReplyLost = meta.story({
  play: async ({ canvas, msw }) => {
    const api = groupsApi();
    msw.use(losingReplies(RETIRE_GROUP, api).handler, ...api);
    await askToRetire(canvas);
    await press(await question("Retire Three-day full body?"), "Retire");
    await pressInToast("Retry");
    await expect(await body().findByText("Routine group retired")).toBeVisible();
    await expect(await canvas.findByRole("button", { name: "Restore" })).toBeVisible();
  },
});

// One change at a time: Enter in a field waits for the other to be answered.
export const NotSavedMeanwhile = meta.story({
  play: async ({ canvas, msw }) => {
    const answer = Promise.withResolvers<void>();
    msw.use(http.post(RETIRE_GROUP, () => answer.promise));
    await askToRetire(canvas);
    await press(await question("Retire Three-day full body?"), "Retire");
    const field = await nameField(canvas);
    await userEvent.type(field, " plan");
    await press(canvas, "Save");
    await expect(sent).toHaveLength(0);
    answer.resolve();
    await expect(await body().findByText("Routine group retired")).toBeVisible();
    await expect(field).toHaveValue("Three-day full body plan");
    await press(canvas, "Save");
    await waitFor(() => expect(sent).toHaveLength(1));
  },
});
export const PhoneRetireConflict = meta.story({ ...RetireConflict.input, globals: PHONE });
export const RetireConflictReloaded = meta.story({
  play: async (context) => {
    const { canvas, msw } = context;
    await RetireConflict.input.play?.(context);
    msw.use(
      ...groupsApi({ groups: [{ ...GROUP.threeDayFullBody, name: "Changed since", version: 2 }] }),
    );
    await press(body(), "Reload");
    await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Changed since"));
  },
});
