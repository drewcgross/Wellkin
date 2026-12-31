import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { ROUTINES_PATH } from "../paths.ts";
import {
  DESKTOP,
  FRAME,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  routinesApi,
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

type Canvas = Parameters<typeof opened>[0];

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
    const menu = await canvas.findByRole("button", { name: "Actions for Instruction" });
    await waitFor(() => expect(document.activeElement).toContainElement(menu));
  },
});
