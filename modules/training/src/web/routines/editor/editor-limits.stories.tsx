import { http, HttpResponse } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { reps, seconds } from "../../../seed/routine-steps.ts";
import { ok } from "../../exercises-page.fixtures.tsx";
import { NEW_ROUTINE_PATH } from "../../paths.ts";
import { DESKTOP, FRAME, GET } from "../routines-page.fixtures.tsx";
import { build, routineOf } from "../story-routine.fixtures.ts";
import {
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

// What a routine may hold, and how many there may be: why it can't be saved, before Save where the
// editor can know it, and never with a Try again that can't work.

/** As many steps as a routine may have. */
const ALL_THE_STEPS = routineOf(usedExercise, {
  name: "Every rest",
  steps: Array.from({ length: 100 }, () => build.rest(seconds(30))),
});
/** Each exercise has as many sets as it may; together they are too many. */
const TOO_MANY_SETS = routineOf(usedExercise, {
  name: "Every set",
  steps: Array.from({ length: 11 }, () =>
    build.exercise(EX.pushUp.id, 50, { repetitions: reps(8) }),
  ),
});

const saves = newSaves();
const meta = preview.meta({
  title: "Training/Routine editor/Limits",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: ALL_THE_STEPS },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([ALL_THE_STEPS, TOO_MANY_SETS], { saves }));
  },
});

// Said before Save, which goes to the last step instead of sending it; one fewer can be saved.
export const TooManySteps = meta.story({
  play: async ({ canvas }) => {
    const [first] = await canvas.findAllByRole("button", { name: "Actions for Rest" });
    if (first) await chooseIn(first, "Duplicate");
    const fix = await canvas.findByRole("link", { name: "Remove steps to get down to 100" });
    await expect(canvas.queryByText("Ready to use")).toBeNull();
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Rests");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const last = canvas.getAllByRole("group", { name: "Rest" }).at(-1);
    await waitFor(() => expect(last).toHaveFocus());
    await expect(saves.all).toHaveLength(0);
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();

    canvas.getByRole("textbox", { name: "Routine name" }).focus();
    await userEvent.click(fix);
    await waitFor(() => expect(last).toHaveFocus());
    const [actions] = canvas.getAllByRole("button", { name: "Actions for Rest" });
    if (actions) await chooseIn(actions, "Remove");
    await waitFor(() => expect(fix).not.toBeInTheDocument());
    await save(canvas);
    await expect(saves.last().steps).toHaveLength(100);
  },
});

export const TooManySets = meta.story({
  args: { at: TOO_MANY_SETS },
  play: async ({ canvas }) => {
    const fix = await canvas.findByRole("link", { name: "Remove sets to get down to 500" });
    const last = await cardOf(canvas, "11 Push-up");
    await retype(last.getByRole("textbox", { name: "Reps" }), "9");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(saves.all).toHaveLength(0);
    await chooseIn(last.getByRole("button", { name: "Actions for Push-up" }), "Remove");
    await waitFor(() => expect(fix).not.toBeInTheDocument());
    await save(canvas);
    await expect(saves.last().steps).toHaveLength(10);
  },
});

const refused = (field: string, rule: string) =>
  HttpResponse.json(
    {
      ok: false,
      error: {
        code: "rule_violation",
        message: "The routine breaks a rule",
        details: { violations: [{ field, rule }] },
      },
    },
    { status: 422 },
  );

// Someone who opens the editor directly learns it from the save. None is ever deleted,
// so trying again can't help.
export const TooManyRoutines = meta.story({
  args: { at: NEW_ROUTINE_PATH },
  beforeEach: ({ msw }) => {
    msw.use(http.post(CREATE, () => refused("id", "too_many")));
  },
  play: async ({ canvas }) => {
    const name = await canvas.findByRole("textbox", { name: "Routine name" });
    await userEvent.type(name, "Leg day");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await canvas.findByText(
        "You have as many routines as Wellkin can keep, so this one wasn't saved.",
      ),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeEnabled();
    await expect(name).toHaveValue("Leg day");
  },
});

const SQUATS = routineOf(usedExercise, {
  name: "Squats",
  steps: [
    build.exercise(EX.gobletSquat.id, 3, { repetitions: reps(8) }),
    build.exercise(EX.pushUp.id, 3, { repetitions: reps(8) }),
  ],
});

// An exercise gone from the library is refused until its step goes, so Save returns once it has.
export const ExerciseGone = meta.story({
  args: { at: SQUATS },
  beforeEach: ({ msw }) => {
    const gone = SQUATS.full.steps[0]?.id ?? "";
    let tries = 0;
    msw.use(
      http.post(EDIT, () => (++tries === 1 ? refused(`${gone}.exerciseId`, "unknown") : undefined)),
      http.post(GET, () => ok(SQUATS.full)),
    );
  },
  play: async ({ canvas }) => {
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Legs");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await canvas.findByText(
        "Goblet squat is no longer in the library, so nothing was saved. Remove it, then save again.",
      ),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();
    await chooseIn(canvas.getByRole("button", { name: "Actions for Goblet squat" }), "Remove");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
  },
});
