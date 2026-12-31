import { http, HttpResponse } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { reps, seconds } from "../../../seed/routine-steps.ts";
import { ok } from "../../exercises-page.fixtures.tsx";
import { NEW_ROUTINE_PATH } from "../../paths.ts";
import { type Canvas, DESKTOP, FRAME, GET } from "../routines-page.fixtures.tsx";
import { build, routineOf } from "../story-routine.fixtures.ts";
import {
  cardOf,
  chooseIn,
  CREATE,
  EDIT,
  editorApi,
  EditorAt,
  newSaves,
  page,
  retype,
  save,
  sees,
} from "./routine-editor.fixtures.tsx";
import { EX, usedExercise } from "./story-library.fixtures.ts";

// What a routine may hold, and how many there may be: why it can't be saved, before Save where the
// editor can know it, and never with a Try again that can't work.

/** As many steps as a routine may have. */
const ALL_THE_STEPS = routineOf(usedExercise, {
  name: "Every rest",
  steps: Array.from({ length: 100 }, () => build.rest(seconds(30))),
});
/** One step more, as only something outside the editor could leave it. */
const TOO_MANY_STEPS = routineOf(usedExercise, {
  name: "One rest too many",
  steps: Array.from({ length: 100 }, () => build.rest(seconds(30))),
});
TOO_MANY_STEPS.full.steps.push({ ...build.rest(seconds(30)), note: null });
/** Each exercise has as many sets as it may; together they are too many. */
const TOO_MANY_SETS = routineOf(usedExercise, {
  name: "Every set",
  steps: Array.from({ length: 11 }, () =>
    build.exercise(EX.pushUp.id, 50, { repetitions: reps(8) }),
  ),
});

/** All the sets a routine may have but five. */
const NEARLY_FULL = routineOf(usedExercise, {
  name: "Nearly every set",
  steps: [
    ...Array.from({ length: 9 }, () => build.exercise(EX.pushUp.id, 50, { repetitions: reps(8) })),
    build.exercise(EX.pushUp.id, 38, { repetitions: reps(8) }),
    build.series(2, [
      build.member(EX.pushUp.id, [{ repetitions: reps(8) }, { repetitions: reps(6) }]),
    ]),
    build.exercise(EX.gobletSquat.id, 5, { repetitions: reps(8) }),
  ],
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
    msw.use(...editorApi([ALL_THE_STEPS, TOO_MANY_STEPS, TOO_MANY_SETS, NEARLY_FULL], { saves }));
  },
});

// Said before Save, which goes to the last step instead of sending it; one fewer can be saved.
export const TooManySteps = meta.story({
  args: { at: TOO_MANY_STEPS },
  play: async ({ canvas }) => {
    const fix = await canvas.findByText("Remove steps to get down to 100");
    await expect(canvas.queryByText("Ready to use")).toBeNull();
    await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Rests");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const last = canvas.getAllByRole("group", { name: "Rest" }).at(-1);
    await waitFor(() => expect(last).toHaveFocus());
    await expect(saves.all).toHaveLength(0);
    await expect(canvas.queryByRole("button", { name: "Try again" })).toBeNull();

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
    const fix = await canvas.findByText("Remove sets to get down to 500");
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

const FULL_OF_STEPS = "This routine has 100 steps, the most it can. Remove one to add another.";
const FULL_OF_SETS = "This routine has 500 sets, the most it can. Remove some to add more.";
const addStep = (canvas: Canvas) => within(canvas.getByRole("group", { name: "Add a step" }));
/** The names of the items in the menu `trigger` opens, which is closed again. */
const itemsIn = async (trigger: HTMLElement) => {
  await userEvent.click(trigger);
  const items = (await page().findAllByRole("menuitem")).map(({ textContent }) => textContent);
  await userEvent.keyboard("{Escape}");
  return items;
};

// With no room for another step, nothing offers one, and the buttons say why.
export const FullOfSteps = meta.story({
  play: async ({ canvas }) => {
    await canvas.findAllByRole("group", { name: "Rest" });
    for (const button of addStep(canvas).getAllByRole("button")) {
      await expect(button).toBeDisabled();
      await expect(button).toHaveAccessibleDescription(FULL_OF_STEPS);
    }
    const [first] = canvas.getAllByRole("button", { name: "Actions for Rest" });
    if (!first) throw new Error("No step has actions");
    const items = await itemsIn(first);
    await expect(items).not.toContain("Duplicate");
    await expect(items).not.toContain("Add exercise after");

    // One fewer, and there is room for one again.
    await chooseIn(first, "Remove");
    await expect(canvas.queryByText(FULL_OF_STEPS)).toBeNull();
    await userEvent.click(addStep(canvas).getByRole("button", { name: "Series" }));
    await sees(canvas, FULL_OF_STEPS);
    // The new series can still be filled.
    const series = await cardOf(canvas, "1 Series");
    await expect(series.getByText("Adding here")).toBeVisible();
  },
});

// Sets fill up as rounds and sets are typed: a number too large becomes the most there is room for.
export const FullOfSets = meta.story({
  args: { at: NEARLY_FULL },
  play: async ({ canvas }) => {
    const squat = await cardOf(canvas, "12 Goblet squat");
    const series = await cardOf(canvas, /^11 /);
    const rounds = series.getByRole("textbox", { name: "Rounds" });
    await retype(rounds, "50");
    await expect(rounds).toHaveValue("7");
    await expect(rounds).toHaveAccessibleDescription(
      "A routine can have 500 sets in all, so the most here is 7.",
    );
    await retype(rounds, "2");
    await expect(rounds).not.toHaveAccessibleDescription(/500 sets/);
    const sets = squat.getByRole("textbox", { name: "Sets" });
    for (const typed of ["40", "20"]) {
      await retype(sets, typed);
      await expect(sets).toHaveValue("10");
      await expect(sets).toBeValid();
      await sees(canvas, "A routine can have 500 sets in all, so the most here is 10.");
    }

    const add = addStep(canvas);
    for (const name of ["Exercise", "Series"]) {
      await expect(add.getByRole("button", { name })).toBeDisabled();
      await expect(add.getByRole("button", { name })).toHaveAccessibleDescription(FULL_OF_SETS);
    }
    await expect(add.getByRole("button", { name: "Rest" })).toBeEnabled();
    const actions = squat.getByRole("button", { name: "Actions for Goblet squat" });
    const items = await itemsIn(actions);
    await expect(items).not.toContain("Duplicate");
    await expect(items).not.toContain("Add exercise after");
    await userEvent.click(squat.getByRole("button", { name: "Customize individual sets" }));
    const addSet = squat.getByRole("button", { name: "Add set" });
    await expect(addSet).toBeDisabled();
    await expect(addSet).toHaveAccessibleDescription(FULL_OF_SETS);
    await save(canvas);
    await expect(saves.last().steps.at(-1)).toMatchObject({ sets: { length: 10 } });
  },
});

// The library stays open as the last of the room goes: it then says why it adds no more.
export const FullFromLibrary = meta.story({
  args: { at: NEARLY_FULL },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Exercise" }));
    const library = within(await canvas.findByRole("complementary", { name: "Exercise library" }));
    const add = await library.findByRole("button", { name: "Add Barbell curl" });
    await userEvent.click(add);
    await cardOf(canvas, "13 Barbell curl");
    await userEvent.click(add);
    // The last has the two sets left, not three.
    const last = await cardOf(canvas, "14 Barbell curl");
    await expect(last.getByRole("textbox", { name: "Sets" })).toHaveValue("2");
    await expect(add).toBeDisabled();
    await expect(add).toHaveAccessibleDescription(FULL_OF_SETS);
    await expect(library.getByText(FULL_OF_SETS)).toHaveFocus();
    await userEvent.click(library.getByRole("button", { name: /^Back extension/ }));
    const shown = within(await page().findByRole("dialog", { name: "Back extension" }));
    const addShown = shown.getByRole("button", { name: /^Add to/ });
    await expect(addShown).toBeDisabled();
    await expect(addShown).toHaveAccessibleDescription(FULL_OF_SETS);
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
