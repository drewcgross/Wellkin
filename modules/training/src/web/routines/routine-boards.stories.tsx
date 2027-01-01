import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import {
  DESKTOP,
  FRAME,
  fromList,
  fromResults,
  opened,
  PHONE,
  RoutedRoutines,
  routinesApi,
  type Canvas,
  SMALL_PHONE,
} from "./routines-page.fixtures.tsx";

// The approved boards' routines, each open at its board's width.

const meta = preview.meta({
  title: "Training/Routines/Boards",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

const opens = (name: string) => ({
  args: { entries: [fromList(name)] },
  play: async ({ canvas }: { canvas: Canvas }) => {
    await expect(await opened(canvas, name)).toBeVisible();
  },
});

/** Opens the routine called `name`, then the sets of `exercise`. */
const opensSets = (name: string, exercise: string) => ({
  args: { entries: [fromList(name)] },
  play: async ({ canvas }: { canvas: Canvas }) => {
    await opened(canvas, name);
    const view = canvas
      .getAllByRole("button", { name: "View sets" })
      .find(
        (button: HTMLElement) => button.getAttribute("aria-describedby") === idOf(canvas, exercise),
      );
    if (!view) throw new Error(`${exercise} has no View sets`);
    await userEvent.click(view);
    await expect(view).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(document.body);
  },
});
const idOf = (canvas: Canvas, exercise: string) =>
  canvas.getByRole("heading", { level: 4, name: exercise }).id;

const RESULTS = [
  "Upper body superset",
  "Pull day with notes",
  "Deadlift day",
  "Back and core",
  "Hips and core",
];
const opensFromResults = {
  args: { entries: [fromResults("Deadlift day", RESULTS)] },
  play: async ({ canvas }: { canvas: Canvas }) => {
    await opened(canvas, "Deadlift day");
    await expect(canvas.getByRole("link", { name: "Back to results" })).toBeVisible();
    await expect(canvas.getByText("3 of 5")).toBeVisible();
  },
};

export const Open = meta.story({
  ...opens("Upper body superset"),
});
export const OpenSets = meta.story({
  ...opensSets("Upper body superset", "Barbell back squat"),
});
export const FromResults = meta.story({
  ...opensFromResults,
});
export const Intervals = meta.story({
  ...opens("Run/walk intervals"),
});
export const Mobility = meta.story({
  ...opens("Hip and shoulder mobility"),
});
export const Mixed = meta.story({
  ...opens("Row, lift and run"),
});
export const Partial = meta.story({
  ...opens("Boxing and core"),
});
export const MissingKit = meta.story({
  ...opens("Machines and curls"),
});
export const Hike = meta.story({
  ...opens("Saturday long hike"),
});
export const NotReady = meta.story({
  ...opens("Hill sprints"),
});
export const LongSeries = meta.story({
  ...opens("Twelve-station circuit"),
});
export const Changed = meta.story({
  ...opens("Full body, spring"),
});
export const PhoneChanged = meta.story({
  ...opens("Full body, spring"),
  globals: PHONE,
});
export const Notes = meta.story({
  ...opensSets("Pull day with notes", "Barbell deadlift"),
});
export const Wellkin = meta.story({
  ...opens("Upper body strength"),
  play: async ({ canvas }) => {
    await opened(canvas, "Upper body strength");
    const partOf = await canvas.findByRole("link", { name: "Upper and lower split" });
    await expect(partOf).toBeVisible();
    // Room for a finger.
    await expect(partOf.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
});

export const PhoneOpen = meta.story({
  ...opens("Upper body superset"),
  globals: PHONE,
});
export const PhoneSets = meta.story({
  ...opensSets("Upper body superset", "Barbell back squat"),
  globals: PHONE,
});
export const PhoneFromResults = meta.story({
  ...opensFromResults,
  globals: PHONE,
});
export const PhoneIntervals = meta.story({
  ...opens("Run/walk intervals"),
  globals: PHONE,
});
export const PhoneMobility = meta.story({
  ...opens("Hip and shoulder mobility"),
  globals: PHONE,
});
export const PhoneMixed = meta.story({
  ...opens("Row, lift and run"),
  globals: PHONE,
});
export const PhonePartial = meta.story({
  ...opens("Boxing and core"),
  globals: PHONE,
});
export const PhoneMissingKit = meta.story({
  ...opens("Machines and curls"),
  globals: PHONE,
});
export const PhoneHike = meta.story({
  ...opens("Saturday long hike"),
  globals: PHONE,
});
export const PhoneNewRoutine = meta.story({
  ...opens("Tuesday routine"),
  globals: PHONE,
});
export const PhoneNotReady = meta.story({
  ...opens("Hill sprints"),
  globals: PHONE,
});
export const PhoneLongSeries = meta.story({
  ...opens("Twelve-station circuit"),
  globals: PHONE,
});
export const PhoneNotes = meta.story({
  ...opensSets("Pull day with notes", "Barbell deadlift"),
  globals: PHONE,
});
export const PhoneWellkin = meta.story({
  ...opens("Upper body strength"),
  globals: PHONE,
});

export const TabletOpen = meta.story({
  ...opens("Row, lift and run"),
  globals: { viewport: { value: "w820" } },
});
export const SmallPhoneOpen = meta.story({
  ...opensSets("Upper body superset", "Barbell back squat"),
  globals: SMALL_PHONE,
});
export const SmallPhoneIntervals = meta.story({
  ...opens("Run/walk intervals"),
  globals: SMALL_PHONE,
});
