import { http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure } from "../../exercises-page.fixtures.tsx";
import { body, failingOnce, losingReplies } from "../../routines/routine-actions.fixtures.ts";
import { type Canvas, DESKTOP, FRAME } from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  EDIT_GROUP,
  editorOf,
  GET_GROUP,
  groupsApi,
  nameField,
  RESTORE_GROUP,
  RETIRE_GROUP,
  type SentGroup,
} from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// Saving, retiring, restoring and reloading a group never overlap, wherever each is asked from,
// and none loses what was typed meanwhile without asking.

const sent: SentGroup[] = [];

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/One at a time",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => {
    sent.length = 0;
    msw.use(...groupsApi({ sent }));
  },
});

const question = async (name: string) => within(await screen.findByRole("alertdialog", { name }));
const press = async (canvas: Pick<Canvas, "findByRole">, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));
const pressInToast = async (name: string) => {
  await waitFor(async () => expect(await body().findByRole("button", { name })).toBeVisible());
  await press(body(), name);
};
const retire = async (canvas: Canvas) => {
  await press(canvas, "Actions for this group");
  await userEvent.click(await canvas.findByRole("menuitem", { name: "Retire" }));
  await press(await question("Retire Three-day full body?"), "Retire");
};
const CHANGED_SINCE = { ...GROUP.threeDayFullBody, name: "Changed since", version: 2 };
const DISCARD = "Discard unsaved changes?";

/** Retires the group, though the editor is told it failed, and then changes its name. */
const retireUnsaid = async ({ canvas, msw }: { canvas: Canvas; msw: StoryMsw }) => {
  const api = groupsApi({ sent });
  msw.use(losingReplies(RETIRE_GROUP, api).handler, ...api);
  await retire(canvas);
  await expect(await body().findByText(/^Couldn't retire this group/)).toBeVisible();
  await userEvent.type(await nameField(canvas), " plan");
};
type StoryMsw = { use: (...handlers: ReturnType<typeof groupsApi>) => void };

// Retired though its reply was lost: saving first goes over that, and there is nothing to ask.
export const RetiredUnsaidThenRetried = meta.story({
  play: async ({ canvas, msw }) => {
    await retireUnsaid({ canvas, msw });
    await pressInToast("Retry");
    await press(await question("Save your changes first?"), "Save changes");
    await expect(await body().findByText("Routine group retired")).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(await canvas.findByRole("button", { name: "Restore" })).toBeVisible();
    await expect(await nameField(canvas)).toHaveValue("Three-day full body plan");
    await expect(sent.at(-1)).toMatchObject({
      name: "Three-day full body plan",
      expectedVersion: 2,
    });
  },
});
export const RetiredUnsaidThenSaved = meta.story({
  play: async ({ canvas, msw }) => {
    await retireUnsaid({ canvas, msw });
    await press(canvas, "Save");
    await expect(await canvas.findByText("Group saved")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Restore" })).toBeVisible();
    await expect(await nameField(canvas)).toHaveValue("Three-day full body plan");
  },
});

/** Changed elsewhere meanwhile, and the newer version can't be read at first. */
const unreadable = () => [
  failingOnce(GET_GROUP, "internal").handler,
  ...groupsApi({ groups: [CHANGED_SINCE], sent }),
];
const asksBeforeReloading = async (canvas: Canvas, typed: string) => {
  const asked = await question(DISCARD);
  await expect(canvas.getByRole("textbox", { name: "Name", hidden: true })).toHaveValue(typed);
  await press(asked, "Discard changes");
  await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Changed since"));
};
// A reload that failed asks about what was typed since, when it is tried again.
export const ReloadFailedThenRetried = meta.story({
  play: async ({ canvas, msw }) => {
    msw.use(http.post(RETIRE_GROUP, () => failure("conflict", 409)));
    await retire(canvas);
    await waitFor(() => expect(body().getByRole("button", { name: "Reload" })).toBeVisible());
    msw.use(...unreadable());
    await pressInToast("Reload");
    await waitFor(() => expect(body().getByRole("button", { name: "Retry" })).toBeVisible());
    await userEvent.type(await nameField(canvas), " plan");
    await pressInToast("Retry");
    await asksBeforeReloading(canvas, "Three-day full body plan");
  },
});
export const SaveConflictReloadRetried = meta.story({
  play: async ({ canvas, msw }) => {
    await userEvent.type(await nameField(canvas), " plan");
    msw.use(...groupsApi({ groups: [CHANGED_SINCE], sent }));
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Discard and reload" });
    msw.use(...unreadable());
    await press(canvas, "Discard and reload");
    await waitFor(() => expect(body().getByRole("button", { name: "Retry" })).toBeVisible());
    await userEvent.type(await nameField(canvas), "s");
    await pressInToast("Retry");
    await asksBeforeReloading(canvas, "Three-day full body plans");
  },
});
// Typed while the newer version was being read: not dropped unasked, nor saved over it meanwhile.
export const ChangedWhileReloading = meta.story({
  play: async ({ canvas, msw }) => {
    msw.use(http.post(RETIRE_GROUP, () => failure("conflict", 409)));
    await retire(canvas);
    await waitFor(() => expect(body().getByRole("button", { name: "Reload" })).toBeVisible());
    const read = Promise.withResolvers<void>();
    msw.use(
      http.post(GET_GROUP, () => read.promise, { once: true }),
      ...groupsApi({ groups: [CHANGED_SINCE], sent }),
    );
    await pressInToast("Reload");
    await userEvent.type(await nameField(canvas), " plan");
    await press(canvas, "Save");
    await expect(sent).toHaveLength(0);
    read.resolve();
    await asksBeforeReloading(canvas, "Three-day full body plan");
  },
});

// A failure's Retry goes once a save starts, so the group isn't saved twice over one version.
export const SavedAfterRestoreFailed = meta.story({
  args: { at: editorOf(GROUP.shortOnTime) },
  play: async ({ canvas, msw }) => {
    const answer = Promise.withResolvers<void>();
    msw.use(
      failingOnce(RESTORE_GROUP, "internal").handler,
      http.post(EDIT_GROUP, () => answer.promise, { once: true }),
    );
    await press(canvas, "Restore");
    await waitFor(() => expect(body().getByRole("button", { name: "Retry" })).toBeVisible());
    await userEvent.type(await nameField(canvas), " days");
    await press(canvas, "Save");
    await waitFor(() => expect(body().queryByRole("button", { name: "Retry" })).toBeNull());
    await press(canvas, "Restore");
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    answer.resolve();
    await expect(await canvas.findByText("Group saved")).toBeVisible();
    await expect(sent).toHaveLength(1);
    await press(canvas, "Restore");
    await expect(await body().findByText("Routine group restored")).toBeVisible();
  },
});
