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
  parameters: { board: "01-open" },
});
export const OpenSets = meta.story({
  ...opensSets("Upper body superset", "Barbell back squat"),
  parameters: { board: "02-open-sets" },
});
export const FromResults = meta.story({
  ...opensFromResults,
  parameters: { board: "03-from-results" },
});
export const Intervals = meta.story({
  ...opens("Run/walk intervals"),
  parameters: { board: "07-intervals" },
});
export const Mobility = meta.story({
  ...opens("Hip and shoulder mobility"),
  parameters: { board: "08-mobility" },
});
export const Mixed = meta.story({
  ...opens("Row, lift and run"),
  parameters: { board: "09-mixed" },
});
export const Partial = meta.story({
  ...opens("Boxing and core"),
  parameters: { board: "23-partial" },
});
export const MissingKit = meta.story({
  ...opens("Machines and curls"),
  parameters: { board: "27-missing-kit" },
});
export const Hike = meta.story({
  ...opens("Saturday long hike"),
  parameters: { board: "10-hike" },
});
export const NotReady = meta.story({
  ...opens("Hill sprints"),
  parameters: { board: "16-not-ready" },
});
export const LongSeries = meta.story({
  ...opens("Twelve-station circuit"),
  parameters: { board: "28-long-series" },
});
export const Changed = meta.story({
  ...opens("Full body, spring"),
  parameters: { board: "21-changed" },
});
export const PhoneChanged = meta.story({
  ...opens("Full body, spring"),
  parameters: { board: "24-phone-changed" },
  globals: PHONE,
});
export const Notes = meta.story({
  ...opensSets("Pull day with notes", "Barbell deadlift"),
  parameters: { board: "29-notes" },
});
export const Wellkin = meta.story({
  ...opens("Upper body strength"),
  parameters: { board: "33-wellkin" },
  play: async ({ canvas }) => {
    await opened(canvas, "Upper body strength");
    const partOf = canvas.getByRole("link", { name: "Part of Upper and lower split" });
    await expect(partOf).toBeVisible();
    // Room for a finger.
    await expect(partOf.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
});

export const PhoneOpen = meta.story({
  ...opens("Upper body superset"),
  globals: PHONE,
  parameters: { board: "04-phone-open" },
});
export const PhoneSets = meta.story({
  ...opensSets("Upper body superset", "Barbell back squat"),
  globals: PHONE,
  parameters: { board: "05-phone-sets" },
});
export const PhoneFromResults = meta.story({
  ...opensFromResults,
  globals: PHONE,
  parameters: { board: "06-phone-from-results" },
});
export const PhoneIntervals = meta.story({
  ...opens("Run/walk intervals"),
  globals: PHONE,
  parameters: { board: "11-phone-intervals" },
});
export const PhoneMobility = meta.story({
  ...opens("Hip and shoulder mobility"),
  globals: PHONE,
  parameters: { board: "12-phone-mobility" },
});
export const PhoneMixed = meta.story({
  ...opens("Row, lift and run"),
  globals: PHONE,
  parameters: { board: "13-phone-mixed" },
});
export const PhonePartial = meta.story({
  ...opens("Boxing and core"),
  globals: PHONE,
  parameters: { board: "26-phone-partial" },
});
export const PhoneMissingKit = meta.story({
  ...opens("Machines and curls"),
  globals: PHONE,
  parameters: { board: "30-phone-missing-kit" },
});
export const PhoneHike = meta.story({
  ...opens("Saturday long hike"),
  globals: PHONE,
  parameters: { board: "14-phone-hike" },
});
export const PhoneNewRoutine = meta.story({
  ...opens("Tuesday routine"),
  globals: PHONE,
  parameters: { board: "18-phone-new-routine" },
});
export const PhoneNotReady = meta.story({
  ...opens("Hill sprints"),
  globals: PHONE,
  parameters: { board: "19-phone-not-ready" },
});
export const PhoneLongSeries = meta.story({
  ...opens("Twelve-station circuit"),
  globals: PHONE,
  parameters: { board: "31-phone-long-series" },
});
export const PhoneNotes = meta.story({
  ...opensSets("Pull day with notes", "Barbell deadlift"),
  globals: PHONE,
  parameters: { board: "32-phone-notes" },
});
export const PhoneWellkin = meta.story({
  ...opens("Upper body strength"),
  globals: PHONE,
  parameters: { board: "37-phone-wellkin" },
});

export const TabletOpen = meta.story({
  ...opens("Row, lift and run"),
  globals: { viewport: { value: "w820" } },
  parameters: { board: "63-820-open" },
});
export const SmallPhoneOpen = meta.story({
  ...opensSets("Upper body superset", "Barbell back squat"),
  globals: SMALL_PHONE,
  parameters: { board: "65-phone320-open" },
});
export const SmallPhoneIntervals = meta.story({
  ...opens("Run/walk intervals"),
  globals: SMALL_PHONE,
  parameters: { board: "66-phone320-intervals" },
});
