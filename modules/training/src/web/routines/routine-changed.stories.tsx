import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { minutes, reps } from "../../seed/routine-steps.ts";
import { routinePath } from "../paths.ts";
import { at, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  DESKTOP,
  FRAME,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  ROUTINES,
  routinesApi,
  routineNamed,
  type Canvas,
} from "./routines-page.fixtures.tsx";
import { EXERCISE } from "./story-exercises.fixtures.ts";
import { build, define } from "./story-routine.fixtures.ts";

// Exercises that retired, changed or were removed since a routine was written.

const SPRING = "Full body, spring";
const [, UPRIGHT_ROW, , REMOVED] = routineNamed(SPRING).full.steps;

/** Wellkin's, of the same exercises: a retired one, and one that changed since. */
const OF_WELLKIN = define({
  name: "Shoulders and squats",
  origin: "system",
  adopted: { [EXERCISE.gobletSquat.id]: { loadBasis: "total" } },
  steps: [
    build.exercise(EXERCISE.dumbbellUprightRow.id, 3, { repetitions: reps(10) }),
    build.exercise(EXERCISE.gobletSquat.id, 3, { repetitions: reps(12) }, { recovery: minutes(1) }),
  ],
});

const meta = preview.meta({
  title: "Training/Routines/Changed exercises",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([...ROUTINES, OF_WELLKIN]));
  },
});

const stepNamed = async (canvas: Canvas, name: string) => {
  const item = (await canvas.findByText(name)).closest("li");
  if (item === null) throw new Error(`${name} is in no step`);
  return within(item);
};

// The owner's own: each says what happened, and Replace leads to that step in the editor.
export const Own = meta.story({
  args: { entries: [pageOf(SPRING)] },
  play: async ({ canvas }) => {
    await opened(canvas, SPRING);
    const row = await stepNamed(canvas, "Dumbbell upright row");
    await expect(
      row.getByText(/Retired from the library\. It stays here until you replace it\./),
    ).toBeVisible();
    const replace = row.getByRole("link", { name: "Replace" });
    await expect(replace).toHaveAccessibleDescription("Dumbbell upright row");
    await expect(replace).toHaveAttribute(
      "href",
      `${pageOf(SPRING)}/edit#${UPRIGHT_ROW?.id}.exercise`,
    );
    const squat = await stepNamed(canvas, "Goblet squat");
    await expect(squat.getByText(/^Updated in the library: load is now/)).toBeVisible();
    await expect(squat.queryByRole("link", { name: /^Replace/ })).toBeNull();
    const removed = await stepNamed(canvas, "Removed exercise");
    await expect(
      removed.getByText(/This exercise was removed\. Its targets are kept\./),
    ).toBeVisible();
    await expect(removed.getByRole("link", { name: "Replace" })).toBeVisible();
    await expect(canvas.getByText("Includes a retired exercise")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Replace or remove exercise 3" }),
    ).toHaveAttribute("href", `${pageOf(SPRING)}/edit#${REMOVED?.id}.exercise`);
  },
});

// Nobody can edit Wellkin's routine, so it offers nothing to do, and says nothing of updates.
export const OfWellkin = meta.story({
  args: { entries: [routinePath(OF_WELLKIN.full.id)] },
  play: async ({ canvas }) => {
    await opened(canvas, OF_WELLKIN.full.name);
    const row = await stepNamed(canvas, "Dumbbell upright row");
    await expect(
      row.getByText("Retired from the library. Make a copy to replace it."),
    ).toBeVisible();
    await expect(canvas.queryByRole("link", { name: /^Replace/ })).toBeNull();
    await expect(canvas.queryByText(/^Updated in the library/)).toBeNull();
  },
});

const RETIRED = "Includes a retired exercise";

// The mark and the filter share their words; a chip takes the filter off again.
export const Filtered = meta.story({
  args: at(""),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const panel = await panelOf(canvas);
    const marked = (await list.findByRole("link", { name: SPRING })).closest("li");
    await expect(marked).toHaveTextContent(`${RETIRED} · Not ready to use`);
    const all = rows(list).length;
    await userEvent.click(panel.getByRole("checkbox", { name: RETIRED }));
    await waitFor(() => expect(rows(list)).toHaveLength(2));
    await expect(rows(list)).toEqual(expect.arrayContaining([SPRING, OF_WELLKIN.full.name]));
    await userEvent.click(list.getByRole("button", { name: `Remove ${RETIRED}` }));
    await waitFor(() => expect(rows(list)).toHaveLength(all));
    await expect(panel.getByRole("checkbox", { name: RETIRED })).not.toBeChecked();
  },
});

export const FilteredByAddress = meta.story({
  args: at("?includes=retired"),
  globals: PHONE,
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await waitFor(() => expect(rows(list)).toHaveLength(2));
    const sheet = await openSheet(canvas);
    await expect(sheet.getByRole("checkbox", { name: RETIRED })).toBeChecked();
  },
});
