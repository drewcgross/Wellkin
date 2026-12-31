import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME, PHONE } from "../routines-page.fixtures.tsx";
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
import { TO_BREAK } from "./series-routines.fixtures.ts";

// Values that can't be used: each goes with the field it was typed in, and so never stops a save
// unseen, and the message about it moves none of the fields.

const saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Unusable values",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: TO_BREAK },
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([TO_BREAK], { saves }));
  },
});

const field = (within_: Canvas, name: string) => within_.getByRole("textbox", { name });
const undo = async (canvas: Canvas) =>
  userEvent.click(await canvas.findByRole("button", { name: "Undo" }));
const memberOf = async (canvas: Canvas, name: string) =>
  within(await canvas.findByRole("group", { name }));
const actionsOf = (canvas: Canvas, name: string) =>
  canvas.getByRole("button", { name: `Actions for ${name}` });
/** Moves the squat into the series that is there or, with `isNew`, one of its own. */
const moveSquat = async (canvas: Canvas, { isNew }: { isNew: boolean }) => {
  await chooseIn(actionsOf(canvas, "Barbell back squat"), "Move into a series");
  const dialog = within(await within(document.body).findByRole("dialog"));
  if (isNew) await userEvent.click(dialog.getByRole("radio", { name: /^A new series/ }));
  await userEvent.click(dialog.getByRole("button", { name: "Move" }));
};
/** Nothing is listed to fix, and the routine saves. */
const nothingLeft = async (canvas: Canvas) => {
  await expect(canvas.queryByRole("link", { name: /^Fix / })).toBeNull();
  await save(canvas);
};

export const RecoveryIntoSeries = meta.story({
  play: async ({ canvas }) => {
    const recovery = async () =>
      field(await cardOf(canvas, "2 Barbell back squat"), "Recovery between sets");
    await retype(await recovery(), "abc");
    await expect(await recovery()).toBeInvalid();
    for (const isNew of [true, false]) {
      await moveSquat(canvas, { isNew });
      await waitFor(() => expect(canvas.queryByRole("link", { name: /^Fix / })).toBeNull());
      await undo(canvas);
      await waitFor(async () => expect(await recovery()).toHaveValue("abc"));
      await expect(await recovery()).toBeInvalid();
      await expect(canvas.getByRole("link", { name: /^Fix the recovery/ })).toBeVisible();
    }
    await moveSquat(canvas, { isNew: false });
    await canvas.findByRole("group", { name: "1c Barbell back squat" });
    await nothingLeft(canvas);
  },
});

// While the number of sets needs fixing its field shows, even once Undo brings a step back whose
// rounds were open in the series.
export const SetsBackFromSeries = meta.story({
  play: async ({ canvas }) => {
    await retype(field(await cardOf(canvas, "2 Barbell back squat"), "Sets"), "abc");
    await moveSquat(canvas, { isNew: false });
    await canvas.findByRole("group", { name: "1c Barbell back squat" });
    await chooseIn(actionsOf(canvas, "Barbell back squat"), "Edit rounds");
    await undo(canvas);
    const back = field(await cardOf(canvas, "2 Barbell back squat"), "Sets");
    await expect(back).toHaveValue("abc");
    await expect(back).toBeInvalid();
    await userEvent.click(canvas.getByRole("link", { name: /^Fix the number of sets/ }));
    await waitFor(() => expect(back).toHaveFocus());
  },
});

export const AnotherTarget = meta.story({
  play: async ({ canvas }) => {
    const run = await cardOf(canvas, "3 Run");
    await retype(field(run, "Distance (km)"), "far");
    await expect(canvas.getByRole("link", { name: "Fix the distance on Run" })).toBeVisible();
    await chooseIn(actionsOf(canvas, "Run"), "Go by duration");
    await waitFor(() => expect(run.queryByRole("textbox", { name: /^Distance/ })).toBeNull());
    await nothingLeft(canvas);
  },
});

export const FewerRoundsAndRemoved = meta.story({
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "1 Superset");
    await chooseIn(actionsOf(canvas, "Hamstring stretch"), "Edit rounds");
    const stretch = await memberOf(canvas, "1b Hamstring stretch");
    await retype(field(stretch, "Time, Round 3"), "abc");
    await expect(canvas.getByRole("link", { name: /^Fix the time/ })).toBeVisible();
    await retype(field(card, "Rounds"), "2");
    await waitFor(() => expect(canvas.queryByRole("link", { name: /^Fix / })).toBeNull());
    await retype(field(card, "Rounds"), "3");
    await expect(field(stretch, "Time, Round 3")).toBeValid();

    await retype(field(stretch, "Time, Round 2"), "abc");
    await chooseIn(actionsOf(canvas, "Hamstring stretch"), "Remove");
    await waitFor(() => expect(canvas.queryByRole("link", { name: /^Fix / })).toBeNull());
    await undo(canvas);
    const back = await memberOf(canvas, "1b Hamstring stretch");
    await waitFor(() => expect(field(back, "Time, Round 2")).toHaveValue("abc"));
    await expect(field(back, "Time, Round 2")).toBeInvalid();
    await chooseIn(actionsOf(canvas, "Hamstring stretch"), "Remove");
    await nothingLeft(canvas);
  },
});

// Copied to another round, a time that can't be used shows there too, though the times agree.
export const TimeSameAsFirst = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("region", { name: "1 Superset" });
    await chooseIn(actionsOf(canvas, "Hamstring stretch"), "Edit rounds");
    const stretch = await memberOf(canvas, "1b Hamstring stretch");
    const time = (round: number) => field(stretch, `Time, Round ${round}`);
    const sameAsFirst = () =>
      chooseIn(stretch.getByRole("button", { name: "Actions for round 3" }), "Same as round 1");
    await retype(time(3), "abc");
    await sameAsFirst();
    await expect(time(3)).toHaveValue("0:45");
    await expect(time(3)).toBeValid();
    await retype(time(3), "1:00");
    await retype(time(1), "abc");
    await sameAsFirst();
    await expect(time(3)).toHaveValue("abc");
    await expect(time(3)).toBeInvalid();
    await retype(time(1), "0:45");
    await userEvent.click(canvas.getByRole("link", { name: /^Fix the time/ }));
    await waitFor(() => expect(time(3)).toHaveFocus());
    await retype(time(3), "0:50");
    await nothingLeft(canvas);
  },
});

// A copy shows what was typed as the original does, and stops the save until it is fixed too.
export const Duplicated = meta.story({
  play: async ({ canvas }) => {
    const squat = await cardOf(canvas, "2 Barbell back squat");
    await retype(field(squat, "Reps"), "abc");
    await chooseIn(actionsOf(canvas, "Barbell back squat"), "Duplicate");
    const copy = await cardOf(canvas, "3 Barbell back squat");
    await expect(field(copy, "Reps")).toHaveValue("abc");
    await expect(field(copy, "Reps")).toBeInvalid();
    await retype(field(squat, "Reps"), "5");
    await userEvent.click(copy.getByRole("button", { name: "Customize individual sets" }));
    await chooseIn(copy.getByRole("button", { name: "Actions for set 1" }), "Duplicate");
    await expect(field(copy, "Reps, Set 2")).toHaveValue("abc");
    await expect(field(copy, "Reps, Set 2")).toBeInvalid();
  },
});

/** A field that grows with its text takes its new width a frame later. */
const settled = () => Promise.all(document.getAnimations().map(({ finished }) => finished));

/** Where the fields on `input`'s line stand in `card`, and how wide each is. */
function lineOf(card: Canvas, input: HTMLElement) {
  const { top } = input.getBoundingClientRect();
  const inputs: HTMLElement[] = card.getAllByRole("textbox");
  return inputs
    .map((each) => each.getBoundingClientRect())
    .filter((box) => Math.abs(box.top - top) < 2)
    .map(({ left, width }) => [Math.round(left), Math.round(width)]);
}

/** Types `text` in the field called `name`: its error moves no field on its line. */
async function keepsPlaces(card: Canvas, name: string, text: string) {
  const input = field(card, name);
  await userEvent.clear(input);
  await userEvent.type(input, text);
  await settled();
  const before = lineOf(card, input);
  await userEvent.tab();
  await expect(input).toBeInvalid();
  await settled();
  await expect(lineOf(card, input), name).toEqual(before);
  const form = document.querySelector("form");
  await expect(form?.scrollWidth).toBe(form?.clientWidth);
}

const errorsKeepPlaces = async (canvas: Canvas) => {
  const bench = await memberOf(canvas, "1a Barbell bench press");
  await keepsPlaces(bench, "Reps", "many");
  await keepsPlaces(bench, "Load (kg)", "heavy");
  const squat = await cardOf(canvas, "2 Barbell back squat");
  await keepsPlaces(squat, "Sets", "x");
  await keepsPlaces(squat, "Load (kg)", "heavy");
  await keepsPlaces(squat, "Recovery between sets", "soon");
  const run = await cardOf(canvas, "3 Run");
  await keepsPlaces(run, "Distance (km)", "far");
  await keepsPlaces(run, "Pace (min/km)", "fast");
};

export const ErrorsKeepPlaces = meta.story({
  play: async ({ canvas }) => errorsKeepPlaces(canvas),
});

export const ErrorsKeepPlacesTablet = meta.story({
  globals: { viewport: { value: "w820" } },
  play: async ({ canvas }) => errorsKeepPlaces(canvas),
});

export const ErrorsKeepPlacesPhone = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => errorsKeepPlaces(canvas),
});

export const ErrorsKeepPlacesSmall = meta.story({
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => errorsKeepPlaces(canvas),
});

const errorsInSets = async (canvas: Canvas) => {
  const squat = await cardOf(canvas, "2 Barbell back squat");
  await userEvent.click(squat.getByRole("button", { name: "Customize individual sets" }));
  await keepsPlaces(squat, "Reps, Set 1", "many");
  await keepsPlaces(squat, "RIR, Set 1", "x");
  await keepsPlaces(squat, "Load (kg), Set 2", "heavy");
  await keepsPlaces(squat, "Recovery after set 3", "soon");
};

export const ErrorsInSets = meta.story({ play: async ({ canvas }) => errorsInSets(canvas) });

export const ErrorsInSetsSmall = meta.story({
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => errorsInSets(canvas),
});

/** Types text no field can use in both, on one line: their messages stand clear of each other. */
async function bothRead(card: Canvas, load: string, reserve: string) {
  for (const name of [reserve, load]) {
    const input = field(card, name);
    await userEvent.clear(input);
    await userEvent.type(input, "x");
    await userEvent.tab();
    await expect(input).toBeInvalid();
  }
  await settled();
  const [first, second] = [load, reserve].map((name) => {
    const input = field(card, name);
    const message = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    if (message === null) throw new Error(`${name} has no message`);
    return { input: input.getBoundingClientRect(), message: message.getBoundingClientRect() };
  });
  if (first === undefined || second === undefined) throw new Error("A message is missing");
  // In the order of their fields, whichever was wrong first, and under them both.
  await expect(first.message.top).toBeGreaterThanOrEqual(first.input.bottom);
  await expect(second.message.top).toBeGreaterThanOrEqual(first.message.bottom);
  await expect(first.message.left).toBeCloseTo(second.message.left, 0);
}

const errorsSideBySide = async (canvas: Canvas) => {
  const squat = await cardOf(canvas, "2 Barbell back squat");
  await userEvent.click(squat.getByRole("button", { name: "Customize individual sets" }));
  await bothRead(squat, "Load (kg), Set 2", "RIR, Set 2");
  const bench = await memberOf(canvas, "1a Barbell bench press");
  await chooseIn(actionsOf(canvas, "Barbell bench press"), "Edit rounds");
  await bothRead(bench, "Load (kg), Round 2", "RIR, Round 2");
};

export const ErrorsSideBySide = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => errorsSideBySide(canvas),
});

export const ErrorsSideBySideSmall = meta.story({
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => errorsSideBySide(canvas),
});
