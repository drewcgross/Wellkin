import { http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { failure } from "../../exercises-page.fixtures.tsx";
import { type Canvas, DESKTOP, FRAME, PHONE } from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  addRoutine,
  editorOf,
  groupsApi,
  LIST_EXERCISES,
  menuOf,
  nameField,
  routinesShown,
} from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// The working sets a group's routines prescribe for each primary muscle, and what they leave out.

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Coverage",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

const section = (canvas: Canvas) => within(canvas.getByRole("region", { name: "Routines" }));
/** The muscles counted, with their sets. */
const counted = (canvas: Canvas) =>
  section(canvas)
    .getAllByText(/^[0-9]+ sets?$/)
    .map((sets) => sets.closest("li")?.textContent);

export const FollowsTheRoutines = meta.story({
  play: async ({ canvas }) => {
    await nameField(canvas);
    await expect(counted(canvas).slice(0, 5)).toEqual([
      "Glutes9 sets",
      "Chest6 sets",
      "Quadriceps6 sets",
      "Shoulders6 sets",
      "Upper back6 sets",
    ]);
    const menu = await menuOf(canvas, "Full body one");
    await userEvent.click(menu.getByRole("menuitem", { name: "Remove from group" }));
    await expect(counted(canvas).slice(0, 2)).toEqual(["Glutes6 sets", "Shoulders6 sets"]);
    await expect(canvas.queryByText(/volume/i)).toBeNull();
  },
});
export const PhoneOpened = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => {
    await nameField(canvas);
    await expect(canvas.getByText("Primary, counted")).not.toBeVisible();
    await userEvent.click(canvas.getByText("Primary muscle coverage"));
    await expect(canvas.getByText("Primary, counted")).toBeVisible();
  },
});
export const OnlyStretches = meta.story({
  args: { at: editorOf(GROUP.mobility) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No working sets to count.")).toBeInTheDocument();
    await expect(await canvas.findByText(/^Activities without working sets/)).toHaveTextContent(
      /^Activities without working sets: Front-to-back leg swing, .* and Arm circles\.$/,
    );
  },
});
// Their names come with the exercises: without those, how many there are is still said.
export const WithoutNames = meta.story({
  ...OnlyStretches.input,
  beforeEach: ({ msw }) => msw.use(http.post(LIST_EXERCISES, () => failure("not_found", 404))),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/^Activities without working sets: [0-9]+\.$/),
    ).toBeVisible();
  },
});
export const PhoneWithoutNames = meta.story({
  ...WithoutNames.input,
  globals: PHONE,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByText("Primary muscle coverage"));
    await expect(
      await canvas.findByText(/^Activities without working sets: [0-9]+\.$/),
    ).toBeVisible();
  },
});
export const NamesWhatItLeavesOut = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerRotation) },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/^Prescribed working sets across the 2 ready routines/),
    ).toHaveTextContent("Leaves out Upper body two and Lower body two.");
  },
});

export const Added = meta.story({
  args: { at: editorOf(GROUP.alongsideRunning) },
  parameters: { board: "45-added" },
  play: async ({ canvas }) => {
    await addRoutine(canvas, "First runs");
    await expect(routinesShown(canvas)).toEqual([
      "Upper body for runners",
      "Hips and core",
      "First runs",
    ]);
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
    await expect(await canvas.findByText(/^Running and Walking\./)).toBeInTheDocument();
  },
});
export const PhoneAdded = meta.story({
  ...Added.input,
  parameters: { board: "46-phone-added" },
  globals: PHONE,
});
export const Mixed = meta.story({
  args: { at: editorOf(GROUP.mixedConditioning) },
  parameters: { board: "51-mixed" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Muscle information is incomplete")).toBeInTheDocument();
    await expect(
      await canvas.findByText(/^Indoor rowing, Running, Shadowboxing, /),
    ).toBeInTheDocument();
    // The rounds of boxing are sets; a row and a run, each done in one go, are not.
    await expect(
      canvas.getByText("Activities without working sets: Indoor rowing and Running."),
    ).toBeInTheDocument();
  },
});
export const PhoneMixed = meta.story({
  ...Mixed.input,
  parameters: { board: "52-phone-mixed" },
  globals: PHONE,
});
export const NoSets = meta.story({
  args: { at: editorOf(GROUP.runningRoutines) },
  parameters: { board: "55-runs" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No working sets to count.")).toBeInTheDocument();
    await expect(await canvas.findByText("Muscle information is incomplete")).toBeInTheDocument();
    await expect(
      await canvas.findByText("Activities without working sets: Running."),
    ).toBeInTheDocument();
  },
});
export const PhoneNoSets = meta.story({
  ...NoSets.input,
  parameters: { board: "56-phone-runs" },
  globals: PHONE,
});
