import { delay, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { kilograms, meters, minutes, reps, seconds } from "../../../seed/routine-steps.ts";
import { SERIES_STEPS_MAX } from "../../../routine/routine-document.ts";
import { GET as GET_EXERCISE } from "../../exercises-page.fixtures.tsx";
import { DESKTOP, FRAME, PHONE } from "../routines-page.fixtures.tsx";
import { build, routineOf, type StoryRoutine } from "../story-routine.fixtures.ts";
import { EMPTY, IMPERIAL, INCOMPLETE, LONG_NAMES, SUPERSET } from "./editor-routines.fixtures.ts";
import {
  type Canvas,
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  stepsOf,
} from "./routine-editor.fixtures.tsx";
import { EX, usedExercise } from "./story-library.fixtures.ts";

// The routine editor's steps: adding from the library, and moving, copying and removing them.

const saves = newSaves();

/** What only a series, a cardio exercise and a recovery's note hold. */
const ANNOTATED = routineOf(usedExercise, {
  name: "Everything noted",
  steps: [
    build.exercise(EX.run.id, 1, { distance: meters(5000) }, { note: "Easy." }),
    build.exercise(EX.walk.id, 1, { duration: minutes(25, 30) }),
    build.exerciseBySet(EX.backSquat.id, [
      {
        ...build.set({ repetitions: reps(5), load: kilograms(80) }),
        recovery: { time: minutes(2), note: "Walk around." },
      },
      build.set({ repetitions: reps(5), load: kilograms(85) }),
    ]),
    build.series(2, [build.member(EX.plank.id, { hold: seconds(30) })], {
      recovery: seconds(60),
      note: "Slowly.",
    }),
  ],
});
/** A series with room for one more. */
const NEARLY_FULL = routineOf(usedExercise, {
  name: "Nearly full",
  steps: [
    build.series(
      2,
      Array.from({ length: SERIES_STEPS_MAX - 1 }, () => build.rest(seconds(5))),
    ),
  ],
});
const OPENED = [NEARLY_FULL, SUPERSET, IMPERIAL, LONG_NAMES, INCOMPLETE, ANNOTATED, EMPTY];

const meta = preview.meta({
  title: "Training/Routine editor/Steps",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi(OPENED, { saves }));
  },
});

/** What each step is called, in order, as its menu names it. */
const stepNames = (canvas: Canvas) =>
  canvas
    .getAllByRole("button", { name: /^Actions for (?!set|warm-up \d)/ })
    .map((button: HTMLElement) => button.getAttribute("aria-label")?.replace("Actions for ", ""));

/** Renames the routine and saves it: its steps are sent as they were opened. */
const keepsSteps = async (canvas: Canvas, routine: StoryRoutine) => {
  await retype(await canvas.findByRole("textbox", { name: "Routine name" }), "Renamed");
  await save(canvas);
  await expect(saves.last().name).toBe("Renamed");
  await expect(saves.last().steps).toEqual(stepsOf(routine));
};

// Steps that weren't changed stay as they were when the rest is saved.
export const KeepsASuperset = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => keepsSteps(canvas, SUPERSET),
});

export const KeepsPaceAndIntervals = meta.story({
  args: { at: IMPERIAL },
  play: async ({ canvas }) => keepsSteps(canvas, IMPERIAL),
});

export const KeepsLongNotes = meta.story({
  args: { at: LONG_NAMES },
  play: async ({ canvas }) => keepsSteps(canvas, LONG_NAMES),
});

export const KeepsUnfinishedSteps = meta.story({
  args: { at: INCOMPLETE },
  play: async ({ canvas }) => keepsSteps(canvas, INCOMPLETE),
});

export const KeepsNotesWithoutAField = meta.story({
  args: { at: ANNOTATED },
  play: async ({ canvas }) => keepsSteps(canvas, ANNOTATED),
});

// A series is one step: it moves and is removed with everything in it.
export const MoveAndRemoveSeries = meta.story({
  args: { at: IMPERIAL },
  play: async ({ canvas }) => {
    await canvas.findByRole("textbox", { name: "Routine name" });
    await expect(stepNames(canvas)).toEqual([
      "Warm-up",
      "series 1",
      "Barbell bench press",
      "Barbell bent-over row",
      "Goblet squat",
      "Run",
      "series 4",
      "Track run",
      "Walk",
      "Cooldown",
    ]);
    await expect(canvas.getByRole("heading", { name: "Barbell bent-over row" })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Track run" })).toBeVisible();
    await chooseIn(canvas.getByRole("button", { name: "Actions for series 4" }), "Move up");
    await chooseIn(canvas.getByRole("button", { name: "Actions for series 1" }), "Remove series");
    await save(canvas);
    const [warmUp, , squat, run, intervals, cooldown] = stepsOf(IMPERIAL);
    await expect(saves.last().steps).toEqual([warmUp, squat, intervals, run, cooldown]);
  },
});

const libraryOf = (canvas: Canvas) =>
  within(canvas.getByRole("complementary", { name: "Exercise library" }));

// Added at the end, or after a step, each after the one before; the version shown is sent.
export const AddFromLibrary = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Exercise" }));
    const library = libraryOf(canvas);
    await waitFor(() =>
      expect(library.getByRole("heading", { name: "Exercise library" })).toHaveFocus(),
    );
    await expect(library.getByText("End of routine")).toBeVisible();
    await userEvent.click(await library.findByRole("button", { name: "Add Goblet squat" }));
    await expect(await canvas.findByText("Goblet squat added")).toBeVisible();
    await expect(stepNames(canvas).at(-1)).toBe("Goblet squat");
    const addSquat = library.getByRole("button", { name: "Add Goblet squat" });
    // Its tooltip stays clear of the star beside it: the row already names the exercise.
    await userEvent.hover(addSquat);
    const tooltip = within(addSquat.parentElement ?? addSquat).getByRole("tooltip", {
      hidden: true,
    });
    await expect(tooltip).toHaveTextContent(/^Add$/);
    const star = library.getByRole("button", { name: /^Favourite.*Goblet squat/ });
    await expect(tooltip.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      star.getBoundingClientRect().right - 1,
    );
    const row = addSquat.closest("li");
    await expect(row).toHaveTextContent("In routine");

    await chooseIn(
      canvas.getByRole("button", { name: "Actions for Push-up" }),
      "Add exercise after",
    );
    await expect(await library.findByText("#3 - Push-up")).toBeVisible();
    await userEvent.click(library.getByRole("button", { name: "Add Plank" }));
    await canvas.findByText("Plank added");
    await userEvent.click(library.getByRole("button", { name: "Add Dead hang" }));
    await canvas.findByText("Dead hang added");
    await expect(stepNames(canvas).slice(7, 10)).toEqual(["Push-up", "Plank", "Dead hang"]);
    await userEvent.click(library.getByRole("button", { name: "Add to end" }));
    await expect(library.getByText("End of routine")).toBeVisible();

    await save(canvas);
    const added = saves.last().steps.at(-1);
    await expect(added).toMatchObject({ exerciseId: EX.gobletSquat.id, exerciseVersion: 3 });
  },
});

// Added faster than the library answers, they still land in the order they were added.
export const AddTwoAtOnce = meta.story({
  args: { at: SUPERSET },
  beforeEach: ({ msw }) => {
    let reads = 0;
    msw.use(
      http.post(GET_EXERCISE, async () => {
        reads += 1;
        // The first of the second two answers last.
        if (reads === 3) await delay(300);
        return undefined;
      }),
    );
  },
  play: async ({ canvas }) => {
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Push-up" }),
      "Add exercise after",
    );
    const library = libraryOf(canvas);
    const add = (name: string) => library.getByRole("button", { name: `Add ${name}` }).click();
    await library.findByRole("button", { name: "Add Plank" });
    add("Plank");
    add("Dead hang");
    await waitFor(() =>
      expect(stepNames(canvas).slice(7, 10)).toEqual(["Push-up", "Plank", "Dead hang"]),
    );
    await userEvent.click(library.getByRole("button", { name: "Add to end" }));
    add("Goblet squat");
    add("Plank");
    await waitFor(() => expect(stepNames(canvas)).toHaveLength(14));
    await expect(stepNames(canvas).slice(-2)).toEqual(["Goblet squat", "Plank"]);
  },
});

// The first takes the last place in the series, so the second goes to the end, as the library says.
export const AddTwoToOnePlace = meta.story({
  args: { at: NEARLY_FULL },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add to series" }));
    const library = libraryOf(canvas);
    const add = await library.findByRole("button", { name: "Add Plank" });
    add.click();
    add.click();
    await cardOf(canvas, "2 Plank");
    await save(canvas);
    const [series, after] = saves.last().steps;
    if (series?.kind !== "series") throw new Error("Not a series");
    await expect(series.steps).toHaveLength(SERIES_STEPS_MAX);
    await expect(after).toMatchObject({ exerciseId: EX.plank.id });
  },
});

const countOf = (library: Canvas) => library.getByText(/^\d+ exercises?$/, { selector: "p" });

// Searching, only favourites, and a group's exercises past the first.
export const FindInLibrary = meta.story({
  args: { at: EMPTY },
  play: async ({ canvas }) => {
    const library = libraryOf(await waitForEditor(canvas));
    await library.findByText("140 exercises");
    await expect(library.queryByRole("button", { name: "Add Strength exercise 50" })).toBeNull();
    await userEvent.click(library.getByRole("button", { name: /^Show more/ }));
    await expect(
      library.getByRole("button", { name: "Add Strength exercise 50" }),
    ).toBeInTheDocument();
    await userEvent.type(library.getByRole("searchbox"), "press");
    await waitFor(() => expect(countOf(library)).toHaveTextContent("2 exercises"));
    await userEvent.clear(library.getByRole("searchbox"));
    await userEvent.click(library.getByRole("button", { name: "Favourites" }));
    await waitFor(() => expect(countOf(library)).toHaveTextContent("3 exercises"));
    await userEvent.type(library.getByRole("searchbox"), "zzz");
    await userEvent.click(await library.findByRole("button", { name: "Clear search" }));
    await waitFor(() => expect(countOf(library)).toHaveTextContent("3 exercises"));
  },
});

const waitForEditor = async (canvas: Canvas) => {
  await canvas.findByRole("textbox", { name: "Routine name" });
  return canvas;
};

// On a phone the library covers the page; Done goes back to what was added.
export const AddOnPhone = meta.story({
  args: { at: EMPTY },
  globals: PHONE,
  play: async ({ canvas }) => {
    await waitForEditor(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "Open the exercise library" }));
    const library = within(await within(document.body).findByRole("dialog"));
    await userEvent.click(await library.findByRole("button", { name: "Add Plank" }));
    await library.findByText("In routine");
    await userEvent.click(library.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(canvas.getByRole("region", { name: "1 Plank" })).toHaveFocus());
  },
});

// A copy follows its step, and Undo takes back only the last change.
export const DuplicateAndUndo = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    const before = [
      "Warm-up",
      "series 1",
      "Barbell bench press",
      "Barbell bent-over row",
      "Rest",
      "Barbell back squat",
      "Rest",
      "Push-up",
      "Instruction",
      "Cooldown",
    ];
    await chooseIn(
      await canvas.findByRole("button", { name: "Actions for Barbell back squat" }),
      "Duplicate",
    );
    await canvas.findByText("Barbell back squat duplicated");
    await expect(stepNames(canvas)).toEqual(before.toSpliced(5, 0, "Barbell back squat"));
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(stepNames(canvas)).toEqual(before);
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// Removing gives focus to the step that takes its place, and Undo ends at the next change.
export const RemoveMovesOn = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    await chooseIn(await canvas.findByRole("button", { name: "Actions for Push-up" }), "Remove");
    await waitFor(() =>
      expect(document.activeElement).toContainElement(
        canvas.getByRole("button", { name: "Actions for Instruction" }),
      ),
    );
    const squat = await cardOf(canvas, /Barbell back squat/);
    await userEvent.click(squat.getByRole("button", { name: "Edit sets" }));
    await expect(canvas.getByRole("button", { name: "Undo" })).toBeVisible();
    await retype(squat.getByRole("textbox", { name: "Reps, Set 1" }), "6");
    await expect(canvas.queryByRole("button", { name: "Undo" })).toBeNull();
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
  },
});
