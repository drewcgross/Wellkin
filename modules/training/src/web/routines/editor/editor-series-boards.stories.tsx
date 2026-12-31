import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME, PHONE, type Canvas } from "../routines-page.fixtures.tsx";
import { chooseIn, editorApi, EditorAt } from "./routine-editor.fixtures.tsx";
import {
  BY_ROUND,
  INTERVALS,
  MOBILITY,
  PUSH_PULL,
  UPPER_BODY,
} from "./series-routines.fixtures.ts";

// The routine editor's series as the approved boards draw them, each in the state its board shows.

const meta = preview.meta({
  title: "Training/Routine editor/Series boards",
  component: EditorAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...editorApi([PUSH_PULL, INTERVALS, MOBILITY, UPPER_BODY, BY_ROUND]));
  },
});

/** Leaves the routine unsaved, as the boards draw it. */
const makeUnsaved = async (canvas: Canvas) => {
  const name = await canvas.findByRole("textbox", { name: "Routine name" });
  await userEvent.type(name, ".");
  await userEvent.click(canvas.getByRole("heading", { name: "Steps" }));
  await expect(canvas.getByText("Unsaved changes")).toBeVisible();
  await expect(canvas.getByText("Ready to use")).toBeVisible();
};

const supersetCircuit = async (canvas: Canvas) => {
  await makeUnsaved(canvas);
  await expect(canvas.getAllByRole("heading", { name: "Superset" })).toHaveLength(2);
  const circuit = within(canvas.getByRole("region", { name: "3 Series" }));
  await expect(circuit.getByRole("textbox", { name: "Rounds" })).toHaveValue("4");
  await expect(circuit.getByRole("textbox", { name: "Recovery between rounds" })).toHaveValue(
    "2 min",
  );
  await expect(circuit.getByRole("group", { name: "3e Jumping jack" })).toBeVisible();
};

export const SupersetCircuit = meta.story({
  args: { at: PUSH_PULL },
  parameters: { board: "03-superset-circuit" },
  play: async ({ canvas }) => supersetCircuit(canvas),
});

export const SupersetCircuitPhone = meta.story({
  args: { at: PUSH_PULL },
  parameters: { board: "04-superset-circuit-390" },
  globals: PHONE,
  play: async ({ canvas }) => supersetCircuit(canvas),
});

const intervals = async (canvas: Canvas) => {
  await makeUnsaved(canvas);
  const series = within(canvas.getByRole("region", { name: "2 Intervals" }));
  await expect(series.getByText("Alternate these each round.")).toBeVisible();
  await expect(series.getByRole("button", { name: "Add recovery between rounds" })).toBeVisible();
  const run = within(series.getByRole("group", { name: "2a Run" }));
  await expect(run.getByRole("textbox", { name: "Distance (m)" })).toHaveValue("400");
  await expect(run.getByRole("textbox", { name: "Pace (min/km)" })).toHaveValue("4:30–5:00");
  await expect(run.getByText(/^Estimated duration: 1:48\W*–\W*2:00$/)).toBeVisible();
};

export const Intervals = meta.story({
  args: { at: INTERVALS },
  parameters: { board: "05-intervals" },
  play: async ({ canvas }) => intervals(canvas),
});

export const IntervalsPhone = meta.story({
  args: { at: INTERVALS },
  parameters: { board: "06-intervals-390" },
  globals: PHONE,
  play: async ({ canvas }) => intervals(canvas),
});

const mobility = async (canvas: Canvas) => {
  await makeUnsaved(canvas);
  const series = within(canvas.getByRole("region", { name: "1 Series" }));
  await expect(series.getAllByText("Each side")).toHaveLength(3);
  await expect(series.getByRole("textbox", { name: "Exercise note" })).toHaveValue(
    "Hold a chair if you need it.",
  );
};

export const Mobility = meta.story({
  args: { at: MOBILITY },
  parameters: { board: "07-mobility" },
  play: async ({ canvas }) => mobility(canvas),
});

export const MobilityPhone = meta.story({
  args: { at: MOBILITY },
  parameters: { board: "08-mobility-390" },
  globals: PHONE,
  play: async ({ canvas }) => mobility(canvas),
});

const moveInto = async (canvas: Canvas) => {
  await makeUnsaved(canvas);
  await chooseIn(canvas.getByRole("button", { name: "Actions for Push-up" }), "Move into a series");
  const dialog = within(
    await within(document.body).findByRole("dialog", { name: "Move Push-up into a series" }),
  );
  await expect(dialog.getByRole("radio", { name: /^#1 - Superset/ })).toBeChecked();
  await expect(dialog.getByText("Barbell bench press, Barbell bent-over row")).toBeVisible();
};

export const MoveInto = meta.story({
  args: { at: UPPER_BODY },
  parameters: { board: "28-move-into" },
  play: async ({ canvas }) => moveInto(canvas),
});

export const MoveIntoPhone = meta.story({
  args: { at: UPPER_BODY },
  parameters: { board: "29-move-into-390" },
  globals: PHONE,
  play: async ({ canvas }) => moveInto(canvas),
});

const moveOut = async (canvas: Canvas) => {
  await makeUnsaved(canvas);
  await userEvent.click(canvas.getByRole("button", { name: "Actions for Barbell bent-over row" }));
  const menu = within(await within(document.body).findByRole("menu"));
  // The board leaves out the targets, and draws "Move down", which a series' last step can't do.
  await expect(menu.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    "Add a note",
    "Target time",
    "Target to failure",
    "Edit rounds",
    "Move up",
    "Move out of series",
    "Add exercise after",
    "Duplicate",
    "Remove",
  ]);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
  await expect(menu.getByRole("menuitem", { name: "Move out of series" })).toHaveFocus();
};

export const MoveOut = meta.story({
  args: { at: UPPER_BODY },
  parameters: { board: "30-move-out" },
  play: async ({ canvas }) => moveOut(canvas),
});

export const MoveOutPhone = meta.story({
  args: { at: UPPER_BODY },
  parameters: { board: "31-move-out-390" },
  globals: PHONE,
  play: async ({ canvas }) => moveOut(canvas),
});

const byRound = async (canvas: Canvas) => {
  await makeUnsaved(canvas);
  const bench = within(canvas.getByRole("group", { name: "1a Barbell bench press" }));
  await expect(bench.getAllByRole("listitem").map((line) => line.textContent)).toEqual([
    expect.stringMatching(/^Rounds 1–2 · 8.reps · 60.kg$/),
    expect.stringMatching(/^Round 3 · 8.reps · 65.kg$/),
  ]);
  const press = within(canvas.getByRole("group", { name: "2a Dumbbell shoulder press" }));
  await userEvent.click(press.getByRole("button", { name: "Edit rounds" }));
  await expect(press.getByRole("textbox", { name: "Load (kg), Round 3" })).toHaveValue("16");
  await expect(press.getByRole("textbox", { name: "Reps, Round 1" })).toHaveFocus();
  await userEvent.click(canvas.getByRole("heading", { name: "Steps" }));
};

export const ByRound = meta.story({
  args: { at: BY_ROUND },
  parameters: { board: "45-by-round" },
  play: async ({ canvas }) => byRound(canvas),
});

export const ByRoundPhone = meta.story({
  args: { at: BY_ROUND },
  parameters: { board: "46-by-round-390" },
  globals: PHONE,
  play: async ({ canvas }) => byRound(canvas),
});
