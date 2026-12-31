import { http } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import { z } from "zod";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure } from "../../exercises-page.fixtures.tsx";
import { editRoutinePath, NEW_ROUTINE_PATH } from "../../paths.ts";
import { DESKTOP, FRAME, type StoryRouter, type Canvas } from "../routines-page.fixtures.tsx";
import { PUSH_UPS } from "./editor-routines.fixtures.ts";
import {
  cardOf,
  chooseIn,
  EDIT,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  press,
} from "./routine-editor.fixtures.tsx";

// A save that was stored though its reply never came. What is typed after it is the user's own, so
// the next save goes over it, unless the routine has changed elsewhere since.

const saves = newSaves();
const losing = (losesReplies: number) =>
  editorApi([PUSH_UPS], {
    saves,
    losesReplies,
    onStore: (change) => {
      changeElsewhere = change;
    },
  });
let router: StoryRouter | undefined;
const address = () => router?.state.location.pathname;
/** Changes what is stored, as another device would. */
let changeElsewhere: (id: string, name: string) => void = () => undefined;

const meta = preview.meta({
  title: "Training/Routine editor/Lost replies",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: {
    at: PUSH_UPS,
    onRouter: (created: StoryRouter) => {
      router = created;
    },
  },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...losing(1));
  },
});

const overVersion = z.object({ expectedVersion: z.number() });
const nameField = (canvas: Canvas) => canvas.findByRole("textbox", { name: "Routine name" });

// Changed before it is sent again, a new one is still one routine, with the change.
export const NewRoutine = meta.story({
  args: { at: NEW_ROUTINE_PATH },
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

// Changed elsewhere before it is sent again, it is the user's to choose, and the newer one opens.
export const NewRoutineChangedElsewhere = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  play: async ({ canvas }) => {
    await userEvent.type(await nameField(canvas), "Leg day");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    changeElsewhere(saves.last().id, "Leg day on the phone");
    await userEvent.type(await nameField(canvas), " at home");
    await press(canvas, "Save");
    await press(canvas, "Discard and reload");
    await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Leg day on the phone"));
    await expect(address()).toBe(editRoutinePath(saves.last().id));
    await userEvent.type(await nameField(canvas), "!");
    await save(canvas);
    await expect(saves.last()).toMatchObject({ name: "Leg day on the phone!", expectedVersion: 2 });
  },
});

// An edit with spaces the server drops and a step it gives a meaning is still known as the user's.
export const Edit = meta.story({
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups ");
    await press(canvas, "Exercise");
    await press(canvas, "Add Goblet squat");
    const card = await cardOf(canvas, "2 Goblet squat");
    await retype(card.getByRole("textbox", { name: "Reps" }), "8");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await retype(card.getByRole("textbox", { name: "Reps" }), "12");
    await save(canvas);
    await expect(saves.last()).toMatchObject({ expectedVersion: 2 });
    await expect(card.getByRole("textbox", { name: "Reps" })).toHaveValue("12");
    await expect(canvas.queryByRole("button", { name: "Discard and reload" })).toBeNull();
  },
});

export const EditTriedAgainAsItWas = meta.story({
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await press(canvas, "Try again");
    await expect(await canvas.findByText("Routine saved")).toBeVisible();
    await expect(await nameField(canvas)).toHaveValue("Press-ups");
  },
});

export const EditChangedElsewhere = meta.story({
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    changeElsewhere(PUSH_UPS.full.id, "Theirs");
    await chooseIn(canvas.getByRole("button", { name: "Actions for Push-up" }), "Remove");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Discard and reload" });
    await expect(await nameField(canvas)).toHaveValue("Press-ups");
    await press(canvas, "Discard and reload");
    await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Theirs"));
  },
});

// Once the newer version is taken, an earlier try is no longer the user's, whoever puts it back.
export const EditPutBackElsewhereAfterReload = meta.story({
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    changeElsewhere(PUSH_UPS.full.id, "Theirs");
    await press(canvas, "Try again");
    await press(canvas, "Discard and reload");
    await waitFor(async () => expect(await nameField(canvas)).toHaveValue("Theirs"));
    changeElsewhere(PUSH_UPS.full.id, "Press-ups");
    await retype(await nameField(canvas), "Mine");
    await press(canvas, "Save");
    await expect(await canvas.findByRole("button", { name: "Discard and reload" })).toBeVisible();
    await expect(saves.last()).toMatchObject({ name: "Mine", expectedVersion: 3 });
  },
});

// Two tries stored, one over the other: what the first held is someone else's when it is back.
export const EditPutBackElsewhereAfterTwoTries = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...losing(2));
  },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await retype(await nameField(canvas), "Floor press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await expect(saves.last()).toMatchObject({ name: "Floor press-ups", expectedVersion: 2 });
    changeElsewhere(PUSH_UPS.full.id, "Press-ups");
    await retype(await nameField(canvas), "Mine");
    await press(canvas, "Save");
    await expect(await canvas.findByRole("button", { name: "Discard and reload" })).toBeVisible();
    await expect(saves.last()).toMatchObject({ name: "Mine", expectedVersion: 1 });
  },
});

// With nobody else there, the second of them is still known as the user's.
export const EditAfterTwoTries = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...losing(2));
  },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await retype(await nameField(canvas), "Floor press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await retype(await nameField(canvas), "Mine");
    await save(canvas);
    await expect(saves.last()).toMatchObject({ name: "Mine", expectedVersion: 3 });
  },
});

// The second of them never stored, what is there is still the first: the user's own.
export const EditAfterTryNotStored = meta.story({
  beforeEach: ({ msw }) => {
    let fails = true;
    msw.use(
      http.post(EDIT, async ({ request }) => {
        const { expectedVersion } = overVersion.parse(await request.clone().json());
        if (!fails || expectedVersion !== 2) return undefined;
        fails = false;
        return failure("internal", 500);
      }),
    );
  },
  play: async ({ canvas }) => {
    await retype(await nameField(canvas), "Press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await retype(await nameField(canvas), "Floor press-ups");
    await press(canvas, "Save");
    await canvas.findByRole("button", { name: "Try again" });
    await retype(await nameField(canvas), "Mine");
    await save(canvas);
    await expect(saves.last()).toMatchObject({ name: "Mine", expectedVersion: 2 });
    await expect(saves.all.map(({ name }) => name)).toEqual([
      "Press-ups",
      "Floor press-ups",
      "Mine",
      "Mine",
    ]);
  },
});
