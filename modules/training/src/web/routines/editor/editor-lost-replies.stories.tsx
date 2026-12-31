import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { editRoutinePath, NEW_ROUTINE_PATH } from "../../paths.ts";
import { DESKTOP, FRAME, type StoryRouter } from "../routines-page.fixtures.tsx";
import { PUSH_UPS } from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
} from "./routine-editor.fixtures.tsx";

// A save that was stored though its reply never came. What is typed after it is the user's own, so
// the next save goes over it, unless the routine has changed elsewhere since.

const saves = newSaves();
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
    msw.use(
      ...editorApi([PUSH_UPS], {
        saves,
        losesFirstReply: true,
        onStore: (change) => {
          changeElsewhere = change;
        },
      }),
    );
  },
});

const nameField = (canvas: Canvas) => canvas.findByRole("textbox", { name: "Routine name" });
const press = async (canvas: Canvas, name: string) =>
  userEvent.click(await canvas.findByRole("button", { name }));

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
