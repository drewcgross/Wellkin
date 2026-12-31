import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME, PHONE, type Canvas, SMALL_PHONE } from "../routines-page.fixtures.tsx";
import { HELD_REPS, IMPERIAL, LONG_NAMES, PUSH_UPS, SUPERSET } from "./editor-routines.fixtures.ts";
import {
  cardOf,
  chooseIn,
  editorApi,
  EditorAt,
  newSaves,
  retype,
  save,
  FIX_ERRORS,
  sees,
} from "./routine-editor.fixtures.tsx";

// An exercise step's sets: edited together while they are the same, or one by one.

const saves = newSaves();

const meta = preview.meta({
  title: "Training/Routine editor/Sets",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    saves.all.length = 0;
    msw.use(...editorApi([SUPERSET, PUSH_UPS, LONG_NAMES, HELD_REPS], { saves }));
  },
});

const pushUps = (canvas: Canvas) => cardOf(canvas, "1 Push-up");
const field = (inside: Canvas, name: string) => inside.getByRole("textbox", { name });

const openSquat = async (canvas: Canvas) => {
  const squat = await cardOf(canvas, /Barbell back squat/);
  await userEvent.click(squat.getByRole("button", { name: "Edit sets" }));
  return squat;
};

/** The exercise step saved last, and its sets. */
const savedSets = () => {
  const step = saves.last().steps.find(({ kind }) => kind === "exercise");
  if (step?.kind !== "exercise") throw new Error("No exercise was saved");
  return step;
};

const count = (value: number) => ({ kind: "fixed", value: { value, unit: "count" } });
const seconds = (value: number) => ({ kind: "fixed", value: { value: value * 1000, unit: "ms" } });

// How many, what each aims at and the recovery between them, changed for every set at once.
export const EditedTogether = meta.story({
  args: { at: PUSH_UPS },
  play: async ({ canvas }) => {
    const card = await pushUps(canvas);
    await retype(field(card, "Sets"), "4");
    await retype(field(card, "Reps"), "8-10");
    await expect(field(card, "Reps")).toHaveValue("8–10");
    await retype(field(card, "RIR"), "2");
    await retype(field(card, "Recovery between sets"), "2-3 min");
    await save(canvas);
    const { sets, recovery, recoveryPer } = savedSets();
    await expect(sets).toHaveLength(4);
    for (const { targets } of sets) {
      await expect(targets).toEqual({
        repetitions: {
          kind: "range",
          low: { value: 8, unit: "count" },
          high: { value: 10, unit: "count" },
        },
        "reps-in-reserve": { kind: "fixed", value: { value: 2, unit: "scale:0-10" } },
      });
    }
    await expect(recoveryPer).toBe("step");
    await expect(recovery?.time).toMatchObject({ kind: "range", low: { value: 120_000 } });
  },
});

// To failure, or a time, in place of reps.
export const AimedOtherwise = meta.story({
  args: { at: PUSH_UPS },
  play: async ({ canvas }) => {
    const card = await pushUps(canvas);
    const aim = card.getByRole("combobox", { name: "What each set targets" });
    await userEvent.selectOptions(aim, "To failure");
    await expect(aim).toHaveValue("to_failure");
    await expect(card.queryByRole("textbox", { name: "RIR" })).toBeNull();
    await userEvent.selectOptions(aim, "Time");
    await retype(field(card, "Time per set"), "0:45");
    await save(canvas);
    for (const { targets } of savedSets().sets)
      await expect(targets).toEqual({ hold: seconds(45) });
  },
});

// Customized, each set and the recovery after it is its own; the table closes to a summary.
export const EditedOneByOne = meta.story({
  args: { at: PUSH_UPS },
  play: async ({ canvas }) => {
    const card = await pushUps(canvas);
    await userEvent.click(card.getByRole("button", { name: "Customize individual sets" }));
    await userEvent.click(card.getByRole("button", { name: "Add warm-up set" }));
    await expect(await canvas.findByText("Warm-up 1 added")).toBeVisible();
    await retype(field(card, "Reps, Warm-up 1"), "5");
    await retype(field(card, "Recovery after warm-up 1"), "30 s");
    await retype(field(card, "Reps, Set 2"), "10");
    await chooseIn(card.getByRole("button", { name: "Actions for set 3" }), "Target to failure");
    await expect(card.getByRole("combobox", { name: "Target, Set 3" })).toHaveValue("to_failure");
    // Nothing follows the last set.
    await expect(card.queryByRole("textbox", { name: "Recovery after set 3" })).toBeNull();

    await userEvent.click(card.getByRole("button", { name: "Done" }));
    await expect(card.getByText("Warm-up: 1 × 5 reps")).toBeVisible();
    await expect(card.getByText("1 × 12 reps")).toBeVisible();
    await expect(card.getByText("1 × 10 reps")).toBeVisible();
    await expect(card.getByText("1 × To failure")).toBeVisible();

    await save(canvas);
    const { sets } = savedSets();
    await expect(sets.map(({ kind }) => kind)).toEqual([
      "warm_up",
      "working",
      "working",
      "working",
    ]);
    await expect(sets.map(({ targets }) => targets.repetitions)).toEqual([
      count(5),
      count(12),
      count(10),
      { kind: "to_failure" },
    ]);
    await expect(sets.map(({ recovery }) => recovery?.time ?? null)).toEqual([
      seconds(30),
      seconds(60),
      seconds(60),
      null,
    ]);
  },
});

// A set's own menu: move, duplicate, make it a warm-up set, note and remove.
export const SetActions = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    const card = await openSquat(canvas);
    const actions = (set: string) => card.getByRole("button", { name: `Actions for ${set}` });
    const loads = () =>
      card.getAllByRole<HTMLInputElement>("textbox", { name: /^Load/ }).map(({ value }) => value);
    await expect(loads()).toEqual(["40", "60", "80", "80", "70"]);
    await chooseIn(actions("set 3"), "Move up");
    await expect(loads()).toEqual(["40", "60", "80", "70", "80"]);
    await chooseIn(actions("set 2"), "Duplicate");
    await expect(loads()).toEqual(["40", "60", "80", "70", "70", "80"]);
    await chooseIn(actions("set 4"), "Remove set");
    await expect(await canvas.findByText("Set 4 removed")).toBeVisible();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        canvas.getByRole("region", { name: /Barbell back squat/ }),
      ),
    );
    await chooseIn(actions("set 1"), "Make it a warm-up set");
    await expect(field(card, "Load (kg), Warm-up 3")).toHaveValue("80");
    await chooseIn(actions("warm-up 1"), "Add a note");
    const note = await card.findByRole("textbox", { name: "Warm-up 1 note" });
    await waitFor(() => expect(note).toHaveFocus());
    await userEvent.type(note, "Bar only.");
    await save(canvas);
    await expect(savedSets().sets[0]?.note).toBe("Bar only.");
  },
});

// A set taken away comes back with its times just as they were typed.
export const UndoRestoresText = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    const card = await openSquat(canvas);
    await retype(field(card, "Recovery after set 1"), "1:75");
    await expect(card.getByText("Enter a time like 1:30 or 2–3 min.")).toBeVisible();
    await expect(field(card, "Recovery after set 2")).toHaveValue("2–3 min");
    await chooseIn(card.getByRole("button", { name: "Actions for set 1" }), "Remove set");
    await expect(field(card, "Recovery after set 1")).toHaveValue("2–3 min");
    await userEvent.click(await canvas.findByRole("button", { name: "Undo" }));
    await expect(field(card, "Recovery after set 1")).toHaveValue("1:75");
    await expect(field(card, "Recovery after set 2")).toHaveValue("2–3 min");
    await expect(card.getByText("Enter a time like 1:30 or 2–3 min.")).toBeVisible();
  },
});

// What can't be used stays as typed, and says how to put it right; closed, the step says it needs
// fixing. Save goes to the first instead of saving.
export const InvalidValues = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    const card = await openSquat(canvas);
    await retype(field(card, "Reps, Set 1"), "5.5");
    await retype(field(card, "Load (kg), Set 2"), "heavy");
    await expect(field(card, "Reps, Set 1")).toHaveValue("5.5");
    await expect(card.getByText("Enter a whole number like 8 or 8–10.")).toBeVisible();
    await expect(card.getByText("Enter a number like 20 or 20–25.")).toBeVisible();
    await sees(canvas, FIX_ERRORS);
    await expect(card.queryByText("Needs fixing")).toBeNull();

    await userEvent.click(card.getByRole("button", { name: "Done" }));
    await expect(card.getByText("Needs fixing")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(field(card, "Reps, Set 1")).toHaveFocus());
    await expect(saves.all).toHaveLength(0);

    await retype(field(card, "Reps, Set 1"), "5");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(field(card, "Load (kg), Set 2")).toHaveFocus());
    await retype(field(card, "Load (kg), Set 2"), "82.5");
    await expect(canvas.getByText("Ready to use")).toBeVisible();
    await save(canvas);
  },
});

// The same on a phone, where each set is a line with its recovery under it.
export const OnPhone = meta.story({
  args: { at: SUPERSET },
  globals: PHONE,
  play: async ({ canvas }) => {
    const card = await openSquat(canvas);
    await retype(field(card, "Load (kg), Set 2"), "85");
    await retype(field(card, "Recovery after set 2"), "2:30");
    await userEvent.click(card.getByRole("button", { name: "Add set" }));
    await expect(field(card, "Recovery after set 3")).toBeVisible();
    await save(canvas);
    await expect(savedSets().sets).toHaveLength(6);
    await expect(savedSets().sets[3]?.recovery?.time).toEqual(seconds(150));
  },
});

/** Where `element`'s text starts across the page. */
const startOf = (element: HTMLElement) =>
  element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft);

/** Whether two fields share no part of the page. */
const isClear = (one: HTMLElement, other: HTMLElement) => {
  const [a, b] = [one.getBoundingClientRect(), other.getBoundingClientRect()];
  return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
};

/** Whether the choice `select` shows fits between its padding: a select never scrolls to say so. */
const showsWhole = (select: HTMLSelectElement) => {
  const { fontSize, fontFamily, paddingLeft, paddingRight } = getComputedStyle(select);
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) throw new Error("Nothing to measure text with");
  pen.font = `${fontSize} ${fontFamily}`;
  const text = pen.measureText(select.selectedOptions[0]?.text ?? "").width;
  return text + parseFloat(paddingLeft) + parseFloat(paddingRight) <= select.clientWidth;
};

// Every value shows whole and stays in the card, under its heading, at each phone width.
const fitsCard = async (canvas: Canvas) => {
  const region = await canvas.findByRole("region", { name: /^1 Half-kneeling/ });
  const card = within(region);
  await userEvent.click(card.getByRole("button", { name: "Edit sets" }));
  await retype(field(card, "Time, Set 3"), "1:30–2:00");
  await retype(field(card, "Load (kg), Set 3"), "102.5");
  for (const input of card.getAllByRole<HTMLInputElement>("textbox")) {
    await expect(input.scrollWidth, input.name).toBeLessThanOrEqual(input.clientWidth);
  }
  const selects = card.getAllByRole<HTMLSelectElement>("combobox");
  await expect(selects.map((select) => select.selectedOptions[0]?.text)).toContain("To failure");
  for (const select of selects) await expect(showsWhole(select), select.name).toBe(true);
  const edge = region.getBoundingClientRect().right;
  for (const menu of card.getAllByRole("button", { name: /^Actions for (set|warm-up)/ })) {
    await expect(menu.getBoundingClientRect().right).toBeLessThan(edge);
  }
  const heading = card.getByText("RIR", { selector: "[aria-hidden] *" });
  await expect(Math.abs(startOf(heading) - startOf(field(card, "RIR, Set 1")))).toBeLessThan(1);
  // The longest range of times keeps clear of the load.
  await retype(field(card, "Time, Set 3"), "10:00–12:30");
  const load = field(card, "Load (kg), Set 3");
  await expect(isClear(field(card, "Time, Set 3"), load)).toBe(true);
  await retype(load, "102.5–112.5");
  await waitFor(() => expect(isClear(field(card, "Time, Set 3"), load)).toBe(true));
  await expect(isClear(load, field(card, "RIR, Set 3"))).toBe(true);
  await retype(load, "102.5");
  // A note starts where its set's values do.
  const note = field(card, "Set 3 note").getBoundingClientRect().left;
  const value = field(card, "Time, Set 3").getBoundingClientRect().left;
  await expect(Math.abs(note - value)).toBeLessThan(1);
};

export const FitsPhone = meta.story({
  args: { at: LONG_NAMES },
  globals: PHONE,
  play: async ({ canvas }) => fitsCard(canvas),
});

export const FitsNarrowestPhone = meta.story({
  args: { at: LONG_NAMES },
  globals: SMALL_PHONE,
  play: async ({ canvas }) => fitsCard(canvas),
});

export const FitsSmallPhone = meta.story({
  args: { at: LONG_NAMES },
  globals: { viewport: { value: "w360" } },
  play: async ({ canvas }) => fitsCard(canvas),
});

// Beside repetitions, the time each is held for has its own room too.
export const HeldRepsOnPhone = meta.story({
  args: { at: HELD_REPS },
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, /Goblet squat/);
    await userEvent.click(card.getByRole("button", { name: "Edit sets" }));
    const hold = field(card, "Hold, Set 1");
    await retype(hold, "10:00–12:30");
    for (const other of ["Reps", "Load (kg)", "RIR"]) {
      await expect(isClear(hold, field(card, `${other}, Set 1`)), other).toBe(true);
    }
    const menu = card.getByRole("button", { name: "Actions for set 1" });
    await expect(isClear(hold, menu)).toBe(true);
    const inCard = card.getByRole("button", { name: "Add set" }).closest("[role=region], section");
    await expect(menu.getBoundingClientRect().right).toBeLessThan(
      inCard?.getBoundingClientRect().right ?? 0,
    );
  },
});

// Pounds shown, typed and kept: what isn't touched keeps its exact weight.
export const InPounds = meta.story({
  args: { at: IMPERIAL },
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([IMPERIAL], { unitSystem: "imperial", saves }));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, /Goblet squat/);
    await retype(field(card, "Load (lb)"), "40");
    await expect(field(card, "Load (lb)")).toHaveValue("40");
    await save(canvas);
    const { targets } = savedSets().sets[0] ?? {};
    await expect(targets?.load).toMatchObject({ kind: "fixed", value: { unit: "kg" } });
    if (targets?.load?.kind !== "fixed") throw new Error("No load was saved");
    await expect(targets.load.value.value).toBeCloseTo(18.144, 2);
    await expect(field(card, "Load (lb)")).toHaveValue("40");
  },
});

// The menu reaches every action by keyboard alone.
export const ByKeyboard = meta.story({
  args: { at: SUPERSET },
  play: async ({ canvas }) => {
    const card = await openSquat(canvas);
    card.getByRole("button", { name: "Actions for set 2" }).focus();
    await userEvent.keyboard("{Enter}");
    const menu = within(await within(document.body).findByRole("menu"));
    await waitFor(() => expect(menu.getByRole("menuitem", { name: "Add a note" })).toHaveFocus());
    await userEvent.keyboard("m{Enter}");
    await expect(await canvas.findByText("Set 2 is now a warm-up set")).toBeVisible();
  },
});
