import { http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { failure } from "../exercises-page.fixtures.tsx";
import { EMPTY, PUSH_UPS } from "../routines/editor/editor-routines.fixtures.ts";
import {
  chooseIn,
  editorApi,
  newSaves,
  press,
  save,
} from "../routines/editor/routine-editor.fixtures.tsx";
import {
  type Canvas,
  changed,
  DESKTOP,
  FRAME,
  PHONE,
  type StoryRouter,
} from "../routines/routines-page.fixtures.tsx";
import {
  CatalogueAt,
  groupsUsingApi,
  IN_GROUPS,
  VOCABULARIES,
  vocabulariesApi,
} from "./system-routines.fixtures.tsx";

// The users' editor over Wellkin's routines, in the Training catalogue.

const ROUTINES = "/training/administration/routines";
const UPPER = changed(PUSH_UPS, { name: "Upper body two", origin: "system" });
const UNFINISHED = changed(EMPTY, { origin: "system" });
const MINE = changed(PUSH_UPS, { id: "01963d40-0000-7000-8000-000000000999", name: "Mine" });
const editOf = ({ full }: typeof UPPER) => `${ROUTINES}/${full.id}/edit`;

const saves = newSaves();
let router: StoryRouter | undefined;
const keepRouter = (created: StoryRouter) => {
  router = created;
};

const meta = preview.meta({
  title: "Training/Administration/Routine editor",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editOf(UPPER), isUnderHeader: true, onRouter: keepRouter },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(
      vocabulariesApi,
      groupsUsingApi(),
      ...editorApi([UPPER, UNFINISHED, MINE], { saves, isAdministered: true }),
    );
  },
});

// A new one is made from system exercises, with nothing of the administrator's own beside them,
// and goes on being edited in the catalogue.
export const NewRoutine = meta.story({
  args: { at: `${ROUTINES}/new` },
  play: async ({ canvas }) => {
    const library = within(await canvas.findByRole("complementary", { name: "Exercise library" }));
    await expect(await library.findByText("140 exercises")).toBeVisible();
    await expect(library.queryByRole("button", { name: /favourite/i })).toBeNull();
    await expect(library.queryByRole("group", { name: "Show" })).toBeNull();
    await userEvent.click(library.getByRole("button", { name: /^Filters/ }));
    await expect(await library.findByRole("button", { name: "Activity" })).toBeVisible();
    await expect(library.queryByText(/Fits my equipment|List your equipment/)).toBeNull();
    await expect(library.queryByRole("button", { name: "Your tags" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Training catalogue" })).toHaveAttribute(
      "href",
      ROUTINES,
    );

    await userEvent.type(canvas.getByRole("textbox", { name: "Routine name" }), "Leg day two");
    await save(canvas);
    await expect(saves.last()).toMatchObject({ name: "Leg day two", steps: [] });
    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(`${ROUTINES}/${saves.last().id}/edit`),
    );
  },
});

const removeExercise = async (canvas: Canvas) =>
  chooseIn(await canvas.findByRole("button", { name: "Actions for Push-up" }), "Remove");
const asked = async () =>
  within(await screen.findByRole("alertdialog", { name: "Save and hide from users?" }));

// A save that would leave a ready routine not ready asks first. Keep editing sends nothing and
// keeps the change; Save sends it, and the routine then says it isn't ready.
export const HidingAsksFirst = meta.story({
  play: async ({ canvas }) => {
    await removeExercise(canvas);
    await press(canvas, "Save");
    const first = await asked();
    await expect(
      first.getByText(
        "Upper body two won't be ready to use, so users won't find it in their routines.",
      ),
    ).toBeVisible();
    await userEvent.click(first.getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(saves.all).toHaveLength(0);
    await expect(canvas.getByRole("button", { name: "Save" })).toHaveFocus();

    await press(canvas, "Save");
    await userEvent.click((await asked()).getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("Routine saved")).toBeVisible();
    await expect(saves.all).toHaveLength(1);
    await expect(canvas.getByText("Not ready")).toBeVisible();

    // Users no longer find it, so saving it again has nothing to ask.
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Level" }), "Advanced");
    await press(canvas, "Save");
    await waitFor(() => expect(saves.all).toHaveLength(2));
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});
// Retired, users don't find it already.
export const RetiredSavesAtOnce = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      ...editorApi([changed(UPPER, { retiredAt: "2026-02-01T08:00:00.000Z" })], {
        saves,
        isAdministered: true,
      }),
    ),
  play: async ({ canvas }) => {
    await removeExercise(canvas);
    await press(canvas, "Save");
    await expect(await canvas.findByText("Routine saved")).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});
export const HidingDialog = meta.story({
  play: async ({ canvas }) => {
    await removeExercise(canvas);
    await press(canvas, "Save");
    await expect((await asked()).getByRole("button", { name: "Keep editing" })).toHaveFocus();
  },
});
// It names the groups users would lose with it: every one they see now, and no other.
export const HidingGroups = meta.story({
  beforeEach: ({ msw }) => msw.use(groupsUsingApi(IN_GROUPS)),
  play: async ({ canvas }) => {
    await removeExercise(canvas);
    await press(canvas, "Save");
    const question = await asked();
    const hidden = within(
      await question.findByRole("list", { name: "These groups will be hidden too:" }),
    );
    await expect(hidden.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Full-body basics",
      "Upper and lower split",
    ]);
    await expect(question.getByRole("button", { name: "Save" })).toBeEnabled();
  },
});
export const PhoneHidingGroups = meta.story({ ...HidingGroups.input, globals: PHONE });
// Only groups users don't see: nothing to say of them.
export const HidingNoGroupUsersSee = meta.story({
  beforeEach: ({ msw }) => msw.use(groupsUsingApi(IN_GROUPS.slice(2))),
  play: async ({ canvas }) => {
    await removeExercise(canvas);
    await press(canvas, "Save");
    const question = await asked();
    await waitFor(() => expect(question.getByRole("button", { name: "Save" })).toBeEnabled());
    await expect(question.queryByText(/hidden too/)).toBeNull();
  },
});
export const PhoneHidingDialog = meta.story({ ...HidingDialog.input, globals: PHONE });

// A change that leaves it ready, or one that never was, is saved without asking.
export const StillReadyDoesNotAsk = meta.story({
  play: async ({ canvas }) => {
    await userEvent.selectOptions(
      await canvas.findByRole("combobox", { name: "Level" }),
      "Advanced",
    );
    await save(canvas);
    await expect(saves.last()).toMatchObject({ level: "advanced" });
  },
});
export const NeverReadyDoesNotAsk = meta.story({
  args: { at: editOf(UNFINISHED) },
  play: async ({ canvas }) => {
    await userEvent.selectOptions(
      await canvas.findByRole("combobox", { name: "Level" }),
      "Advanced",
    );
    await save(canvas);
    await expect(saves.all).toHaveLength(1);
  },
});

// The catalogue never opens a private routine, not even the administrator's own.
export const PrivateIsNotThere = meta.story({
  args: { at: editOf(MINE) },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "This routine isn't available" }),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "See all routines" })).toHaveAttribute(
      "href",
      ROUTINES,
    );
  },
});
export const PrivatePageIsNotThere = meta.story({
  args: { at: `${ROUTINES}/${MINE.full.id}` },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "This routine isn't available" }),
    ).toBeVisible();
  },
});

// Anyone but an administrator finds nothing at the editor's address.
export const NotForUsers = meta.story({
  args: { at: `${ROUTINES}/new` },
  beforeEach: ({ msw }) => {
    msw.use(http.post(VOCABULARIES, () => failure("forbidden", 403)));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(canvas.queryByRole("textbox", { name: "Routine name" })).toBeNull();
  },
});
