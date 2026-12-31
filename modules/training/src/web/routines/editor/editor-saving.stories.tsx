import { delay, http, HttpResponse } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure, GET as GET_EXERCISE, ok } from "../../exercises-page.fixtures.tsx";
import { editRoutinePath, NEW_ROUTINE_PATH, ROUTINES_PATH, routinePath } from "../../paths.ts";
import { DESKTOP, FRAME, GET, type StoryRouter } from "../routines-page.fixtures.tsx";
import { routineOf } from "../story-routine.fixtures.ts";
import { PUSH_UPS } from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  CREATE,
  EDIT,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
} from "./routine-editor.fixtures.tsx";
import { EX, usedExercise } from "./story-library.fixtures.ts";

// Saving the routine editor, what stops a save, and leaving with changes.

const saves = newSaves();
const WELLKIN = routineOf(usedExercise, { name: "First runs", origin: "system", steps: [] });
let router: StoryRouter | undefined;
const keepRouter = (created: StoryRouter) => {
  router = created;
};
const address = () => router?.state.location.pathname;

const meta = preview.meta({
  title: "Training/Routine editor/Saving",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: PUSH_UPS, onRouter: keepRouter },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([PUSH_UPS, WELLKIN], { saves }));
  },
});

const nameField = (canvas: Canvas) => canvas.findByRole("textbox", { name: "Routine name" });
const press = async (canvas: Canvas, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));

// A name is all a routine needs to be saved; it isn't ready until it has an exercise.
export const CreateWithOnlyAName = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  play: async ({ canvas }) => {
    await expect(await nameField(canvas)).toHaveAccessibleName("Routine name");
    await expect(canvas.queryByText("Name the routine to save it.")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.type(await nameField(canvas), "Leg day");
    await save(canvas);
    await expect(saves.last()).toMatchObject({ name: "Leg day", steps: [], level: null });
    await expect(canvas.getByText("Not ready to use yet")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Add an exercise" })).toBeVisible();

    // It stays open where it was, at its own address, and the next save edits it.
    await waitFor(() => expect(address()).toBe(editRoutinePath(saves.last().id)));
    await expect(await nameField(canvas)).toHaveValue("Leg day");
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Level" }), "Advanced");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saves.all).toHaveLength(2));
    await expect(saves.last()).toMatchObject({
      id: saves.all[0]?.id,
      expectedVersion: 1,
      level: "advanced",
    });
  },
});

// Without one it can't be: Save says so and goes to the name.
export const UnnamedNotSaved = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  play: async ({ canvas }) => {
    await press(canvas, "Add a description");
    const description = await canvas.findByRole("textbox", { name: "Description" });
    await waitFor(() => expect(description).toHaveFocus());
    await userEvent.type(description, "Twice a week.");
    // What can still be added comes after what is there.
    const addNote = canvas.getByRole("button", { name: "Add a note" });
    await expect(addNote.getBoundingClientRect().top).toBeGreaterThan(
      description.getBoundingClientRect().bottom,
    );
    await press(canvas, "Save");
    await expect(await canvas.findByText("Name the routine to save it.")).toBeVisible();
    await waitFor(async () => expect(await nameField(canvas)).toHaveFocus());
    await expect(saves.all).toHaveLength(0);
  },
});

// A create sent again after it failed keeps its id, so it is stored once.
export const TryAgain = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  beforeEach: ({ msw }) => {
    const ids: string[] = [];
    msw.use(
      http.post(CREATE, async ({ request }) => {
        const body: unknown = await request.clone().json();
        ids.push(JSON.stringify(body));
        // The first fails; the second must be the same request.
        if (ids.length === 1) return failure("internal", 500);
        return ids[0] === ids[1] ? undefined : failure("invalid_input", 400);
      }),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), "Leg day");
    await press(canvas, "Save");
    await press(canvas, "Try again");
    await expect(await canvas.findByText("Routine saved")).toBeVisible();
    await expect(saves.all).toHaveLength(1);
  },
});

// Stored, but the reply never came: changed before it is sent again, it is still one routine, with
// the change.
export const ChangedAfterLostReply = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([PUSH_UPS], { saves, losesFirstReply: true }));
  },
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), "Leg day");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await userEvent.type(await nameField(canvas), " at home");
    await save(canvas);
    await expect(new Set(saves.all.map(({ id }) => id)).size).toBe(1);
    await expect(saves.last()).toMatchObject({ name: "Leg day at home", expectedVersion: 1 });
    await waitFor(() => expect(address()).toBe(editRoutinePath(saves.last().id)));
    await expect(await nameField(canvas)).toHaveValue("Leg day at home");
  },
});

// A change after a save that failed puts the failure away, so Undo is offered again.
export const ChangedAfterFailure = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(EDIT, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await chooseIn(canvas.getByRole("button", { name: "Actions for Push-up" }), "Remove");
    await expect(await canvas.findByText("Push-up removed")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
    await press(canvas, "Undo");
    await cardOf(canvas, "1 Push-up");
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
  },
});

// While it saves, what changes meanwhile is kept and still unsaved after.
export const ChangedWhileSaving = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(EDIT, async () => {
        await delay(400);
        return undefined;
      }),
    );
  },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await expect(await canvas.findByText("Saving changes…")).toBeVisible();
    const card = await cardOf(canvas, "1 Push-up");
    await retype(card.getByRole("textbox", { name: "Reps" }), "15");
    await waitFor(() => expect(canvas.getByText("Unsaved changes")).toBeVisible());
    await expect(card.getByRole("textbox", { name: "Reps" })).toHaveValue("15");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
  },
});

const NEWER = {
  ...PUSH_UPS.full,
  name: "Changed on another device",
  version: 2,
};

// Changed elsewhere since it was opened: nothing is saved over it, and the draft stays until the
// user chooses the newer one.
export const ChangedElsewhere = meta.story({
  beforeEach: ({ msw }) => {
    let reads = 0;
    msw.use(
      http.post(GET, () => ok(++reads === 1 ? PUSH_UPS.full : NEWER)),
      http.post(EDIT, () => failure("conflict", 409)),
    );
  },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Mine");
    await press(canvas, "Save");
    const reload = await canvas.findByRole("button", { name: "Discard and reload" });
    await expect(await nameField(canvas)).toHaveValue("Mine");
    await userEvent.click(reload);
    await waitFor(async () =>
      expect(await nameField(canvas)).toHaveValue("Changed on another device"),
    );
    await expect(await nameField(canvas)).toHaveFocus();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

const conflictOver = (exerciseId: string) =>
  HttpResponse.json(
    {
      ok: false,
      error: { code: "conflict", message: "Changed", details: { exerciseId, currentVersion: 4 } },
    },
    { status: 409 },
  );

// An exercise added just before it changed: the save fails, the step follows the exercise as it
// is now, and saving again sends that version.
export const ExerciseChanged = meta.story({
  beforeEach: ({ msw }) => {
    let tries = 0;
    let reads = 0;
    msw.use(
      http.post(GET_EXERCISE, () =>
        ok(
          ++reads === 1
            ? EX.gobletSquat
            : { ...EX.gobletSquat, version: 4, performanceFields: ["repetitions", "load"] },
        ),
      ),
      http.post(EDIT, () => (++tries === 1 ? conflictOver(EX.gobletSquat.id) : undefined)),
    );
  },
  play: async ({ canvas }) => {
    await press(canvas, "Exercise");
    await press(canvas, "Add Goblet squat");
    const card = await cardOf(canvas, "2 Goblet squat");
    await retype(card.getByRole("textbox", { name: "Reps" }), "8");
    await expect(card.getByRole("textbox", { name: "RIR" })).toBeVisible();
    await press(canvas, "Save");
    await expect(
      await canvas.findByText(/^Goblet squat changed in the library, so nothing was saved\./),
    ).toBeVisible();
    await expect(card.queryByRole("textbox", { name: "RIR" })).toBeNull();
    await expect(card.getByRole("textbox", { name: "Reps" })).toHaveValue("8");
    await press(canvas, "Try again");
    await expect(await canvas.findByText("Routine saved")).toBeVisible();
    await expect(saves.last().steps.at(-1)).toMatchObject({
      exerciseId: EX.gobletSquat.id,
      exerciseVersion: 4,
    });
  },
});

// With a value typed that the exercise no longer records, the step isn't changed for its author:
// it says what changed, and saves once that is reviewed.
export const ExerciseChangedUnderAValue = meta.story({
  beforeEach: ({ msw }) => {
    let tries = 0;
    let reads = 0;
    msw.use(
      http.post(GET_EXERCISE, () =>
        ok(
          ++reads === 1
            ? EX.gobletSquat
            : { ...EX.gobletSquat, version: 4, performanceFields: ["repetitions", "load"] },
        ),
      ),
      http.post(EDIT, () => (++tries === 1 ? conflictOver(EX.gobletSquat.id) : undefined)),
    );
  },
  play: async ({ canvas }) => {
    await press(canvas, "Exercise");
    await press(canvas, "Add Goblet squat");
    const card = await cardOf(canvas, "2 Goblet squat");
    await retype(card.getByRole("textbox", { name: "RIR" }), "2");
    await press(canvas, "Save");
    await expect(
      await canvas.findByText(
        "Goblet squat changed in the library, so nothing was saved. Review its changes, then try again.",
      ),
    ).toBeVisible();
    await expect(card.getByRole("textbox", { name: "RIR" })).toHaveValue("2");
    await press(card, "Review changes");
    const review = within(await within(document.body).findByRole("dialog"));
    await expect(review.getByText("Reps in reserve: 2")).toBeVisible();
    await userEvent.click(review.getByRole("button", { name: "Use current" }));
    await expect(card.queryByRole("textbox", { name: "RIR" })).toBeNull();
    await press(canvas, "Save");
    await expect(await canvas.findByText("Routine saved")).toBeVisible();
    await expect(saves.last().steps.at(-1)).toMatchObject({ exerciseVersion: 4 });
  },
});

// Discard asks first, then puts everything back.
export const Discard = meta.story({
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Mine");
    const card = await cardOf(canvas, "1 Push-up");
    await retype(card.getByRole("textbox", { name: "Recovery between sets" }), "1:75");
    await press(canvas, "Discard");
    const body = within(document.body);
    await userEvent.click(await body.findByRole("button", { name: "Keep editing" }));
    await expect(await nameField(canvas)).toHaveValue("Mine");
    await press(canvas, "Discard");
    await userEvent.click(await body.findByRole("button", { name: "Discard changes" }));
    await waitFor(async () => expect(await nameField(canvas)).toHaveFocus());
    await expect(await nameField(canvas)).toHaveValue("Upper body superset");
    await expect(card.getByRole("textbox", { name: "Recovery between sets" })).toHaveValue("1 min");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// Leaving asks too, with a value still being typed as with one already changed.
export const Leave = meta.story({
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "1 Push-up");
    await userEvent.type(card.getByRole("textbox", { name: "Reps" }), "5");
    await userEvent.click(canvas.getByRole("link", { name: "Upper body superset" }));
    const dialog = within(await within(document.body).findByRole("alertdialog"));
    await expect(address()).toBe(editRoutinePath(PUSH_UPS.full.id));
    await userEvent.click(dialog.getByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(address()).toBe(routinePath(PUSH_UPS.full.id)));
  },
});

// The browser's Back asks as a link does.
export const LeaveByBack = meta.story({
  args: { from: routinePath(PUSH_UPS.full.id) },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Mine");
    void router?.navigate(-1);
    const body = within(document.body);
    await userEvent.click(await body.findByRole("button", { name: "Keep editing" }));
    await expect(address()).toBe(editRoutinePath(PUSH_UPS.full.id));
    await waitFor(() => expect(body.queryByRole("alertdialog")).toBeNull());
    await expect(await nameField(canvas)).toHaveValue("Mine");
    void router?.navigate(-1);
    await userEvent.click(await body.findByRole("button", { name: "Discard changes" }));
    await waitFor(() => expect(address()).toBe(routinePath(PUSH_UPS.full.id)));
  },
});

// Nor does it slip out when the click lands as the field is left, holding text it can't use.
export const LeaveAtOnce = meta.story({
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "1 Push-up");
    const recovery = card.getByRole("textbox", { name: "Recovery between sets" });
    await userEvent.clear(recovery);
    await userEvent.type(recovery, "1:7");
    const link = canvas.getByRole("link", { name: "Upper body superset" });
    // A tap leaves the field and clicks in one go, with no task in between.
    recovery.blur();
    await Promise.resolve();
    link.click();
    const dialog = within(await within(document.body).findByRole("alertdialog"));
    await expect(address()).toBe(editRoutinePath(PUSH_UPS.full.id));
    await userEvent.click(dialog.getByRole("button", { name: "Keep editing" }));
    await expect(recovery).toHaveValue("1:7");
    await expect(recovery).toBeInvalid();
  },
});

// Nothing to edit in a Wellkin routine, or in one that isn't there.
export const NotYours = meta.story({
  args: { at: WELLKIN },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "You can only edit your own routines" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "Open the routine" }));
    await expect(address()).toBe(routinePath(WELLKIN.full.id));
  },
});

export const Missing = meta.story({
  args: { at: editRoutinePath("01963d40-0000-7000-8000-000000999999") },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "This routine isn't available" }),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "See all routines" })).toHaveAttribute(
      "href",
      ROUTINES_PATH,
    );
  },
});
