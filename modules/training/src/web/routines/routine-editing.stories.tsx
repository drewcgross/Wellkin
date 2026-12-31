import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { MAX_PRIVATE_ROUTINES } from "../../routine/routine-document.ts";
import { ROUTINES_PATH } from "../paths.ts";
import { RETIRED_ROUTINE } from "./own-routines.fixtures.ts";
import {
  DESKTOP,
  FRAME,
  opened,
  pageOf,
  PHONE,
  ROUTINES,
  RoutedRoutines,
  routinesApi,
  type Canvas,
} from "./routines-page.fixtures.tsx";

// The ways from the Routines tab into the routine editor.

const meta = preview.meta({
  title: "Training/Routines/Editing",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  args: { entries: [ROUTINES_PATH] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

const startsNew = async (canvas: Canvas) => {
  await userEvent.click(await canvas.findByRole("link", { name: "New routine" }));
  await expect(await canvas.findByRole("textbox", { name: "Routine name" })).toHaveValue("");
};

export const NewRoutine = meta.story({ play: async ({ canvas }) => startsNew(canvas) });
export const PhoneNewRoutine = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => startsNew(canvas),
});
export const TabletNewRoutine = meta.story({
  globals: { viewport: { value: "w820" } },
  play: async ({ canvas }) => startsNew(canvas),
});
export const FirstRoutine = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([]));
  },
  play: async ({ canvas }) => startsNew(canvas),
});

// As many as the user can have, most of them retired: New routine says why it can't be used.
const FULL = [
  ...ROUTINES,
  ...Array.from({ length: MAX_PRIVATE_ROUTINES }, (_, index) => {
    const id = `01963d40-0000-7000-8000-${String(900_000 + index).padStart(12, "0")}`;
    return {
      full: { ...RETIRED_ROUTINE.full, id },
      summary: { ...RETIRED_ROUTINE.summary, id },
    };
  }),
];
const cantStart = async (canvas: Canvas) => {
  const start = await canvas.findByRole("button", { name: "New routine" });
  await expect(start).toBeDisabled();
  await expect(start).toHaveAccessibleDescription(
    "You have as many routines as Wellkin can keep, retired ones included, so you can't add another.",
  );
  await expect(canvas.queryByRole("link", { name: "New routine" })).toBeNull();
};
export const Full = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(FULL));
  },
  play: async ({ canvas }) => cantStart(canvas),
});
export const PhoneFull = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(FULL));
  },
  globals: PHONE,
  play: async ({ canvas }) => cantStart(canvas),
});
export const TabletFull = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(FULL));
  },
  globals: { viewport: { value: "w820" } },
  play: async ({ canvas }) => cantStart(canvas),
});

export const EditOwn = meta.story({
  args: { entries: [pageOf("Upper body superset")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Upper body superset");
    await userEvent.click(canvas.getByRole("link", { name: "Edit" }));
    await expect(await canvas.findByRole("textbox", { name: "Routine name" })).toHaveValue(
      "Upper body superset",
    );
  },
});

export const WellkinsNotEdited = meta.story({
  args: { entries: [pageOf("First runs")] },
  play: async ({ canvas }) => {
    await opened(canvas, "First runs");
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
  },
});

// Each thing left to do leads to where the editor does it.
export const FinishInstruction = meta.story({
  args: { entries: [pageOf("Hill sprints")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Hill sprints");
    await userEvent.click(canvas.getByRole("link", { name: "Write the instruction" }));
    const words = await canvas.findByRole("textbox", { name: "Instruction" });
    await waitFor(() => expect(words).toHaveFocus());
  },
});
