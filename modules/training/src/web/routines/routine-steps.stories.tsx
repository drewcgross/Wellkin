import { expect, userEvent, within } from "storybook/test";
import { StepKind } from "../../routine/routine-document.ts";
import { hasOwnSets } from "../../routine/set-summary.ts";
import preview from "../../../../../.storybook/preview.tsx";
import {
  DESKTOP,
  FRAME,
  opened,
  pageOf,
  routineNamed,
  RoutedRoutines,
  routinesApi,
} from "./routines-page.fixtures.tsx";

// What a routine's steps say, whatever the width.

const meta = preview.meta({
  title: "Training/Routines/Steps",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

type Canvas = Parameters<typeof opened>[0];

/** The step cards, in order, as they read: each value is kept whole by invisible characters. */
const cardsOf = (canvas: Canvas) =>
  canvas
    .getAllByRole("heading", { level: 4 })
    .map(
      (heading: HTMLElement) =>
        heading
          .closest("section")
          ?.textContent.replaceAll("\u00a0", " ")
          .replaceAll("\u2060", "") ?? "",
    );

// Every set in its table, and put away again.
export const Sets = meta.story({
  args: { entries: [pageOf("Pull day with notes")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Pull day with notes");
    await userEvent.click(canvas.getByRole("button", { name: "View sets" }));
    const rows = within(canvas.getByRole("table")).getAllByRole("row");
    await expect(
      within(canvas.getByRole("table"))
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Set", "Reps", "Load (kg)", "RIR", "Recovery after set"]);
    await expect(rows.at(-2)).toHaveTextContent("Set 4To failure90––");
    await userEvent.click(canvas.getByRole("button", { name: "Hide sets" }));
    await expect(canvas.queryByRole("table")).toBeNull();
  },
});

const DEADLIFTS = "Deadlift day";
/** Its deadlifts, whose sets differ, and the same again: two exercises whose sets can be viewed. */
const TWICE = (() => {
  const found = routineNamed(DEADLIFTS);
  const steps = found.full.steps.flatMap((step) =>
    step.kind === StepKind.Exercise && hasOwnSets(step)
      ? [step, { ...step, id: "01963d40-0000-7000-8000-000000000901" }]
      : [step],
  );
  return { ...found, full: { ...found.full, steps } };
})();
// One button for every exercise's sets: it hides them only once all are shown.
export const AllSets = meta.story({
  args: { entries: [pageOf(DEADLIFTS)] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([TWICE]));
  },
  play: async ({ canvas }) => {
    await opened(canvas, DEADLIFTS);
    for (const view of canvas.getAllByRole("button", { name: "View sets" }).slice(1)) {
      await userEvent.click(view);
    }
    await expect(canvas.getAllByRole("table")).toHaveLength(1);
    await userEvent.click(canvas.getByRole("button", { name: "View all sets" }));
    await expect(canvas.getAllByRole("table")).toHaveLength(2);
    await userEvent.click(canvas.getByRole("button", { name: "Hide all sets" }));
    await expect(canvas.queryAllByRole("table")).toEqual([]);
    await expect(canvas.getByRole("button", { name: "View all sets" })).toBeVisible();
  },
});

// Beside a paced distance or duration, the estimate of the other, in a series too.
export const Estimates = meta.story({
  args: { entries: [pageOf("Run/walk intervals")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Run/walk intervals");
    const [distance, series, duration] = cardsOf(canvas);
    await expect(distance).toContain("Estimated duration: 6:00–6:30");
    await expect(series).toContain("Estimated duration: 1:48–2:00");
    await expect(duration).toContain("Estimated distance: 2.0–2.7 km");
  },
});

// Pounds and miles for an imperial user; a repeat inside a series stays in meters.
export const Imperial = meta.story({
  args: { entries: [pageOf("Run/walk intervals")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(undefined, "imperial"));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Run/walk intervals");
    const [run, series] = cardsOf(canvas);
    await expect(run).toContain("0.62 mi · 9:39–10:28 min/mi");
    await expect(series).toContain("400 m · 7:15–8:03 min/mi");
  },
});

export const ImperialSets = meta.story({
  args: { entries: [pageOf("Deadlift day")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(undefined, "imperial"));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Deadlift day");
    await userEvent.click(canvas.getByRole("button", { name: "View sets" }));
    await expect(canvas.getByRole("columnheader", { name: "Load (lb)" })).toBeVisible();
  },
});

// An exercise removed outside the app keeps its place and its targets.
export const RemovedExercise = meta.story({
  args: { entries: [pageOf("Full body, spring")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Full body, spring");
    await expect(canvas.getByRole("heading", { name: "Removed exercise" })).toBeVisible();
    await expect(cardsOf(canvas)[2]).toContain("3 × 10 reps");
  },
});

// Only its owner is told what is left before a routine is ready.
export const WhatIsLeft = meta.story({
  args: { entries: [pageOf("Hill sprints")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Hill sprints");
    await expect(canvas.getByText("Not ready to use yet")).toBeVisible();
    await expect(canvas.getByText(/2 things to finish/)).toBeVisible();
  },
});

// The narrowest screens: nothing scrolls sideways but the table of sets.
export const Narrowest = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => {
    await opened(canvas, "Upper body superset");
    await userEvent.click(canvas.getByRole("button", { name: "View sets" }));
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
});
