import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { DESKTOP, FRAME, PHONE } from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  editorOf,
  groupsApi,
  openLibrary,
  previewOf,
  previewShown,
  routinesShown,
} from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

// A look at a routine from its group, or from the library before adding it.

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Preview",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(GROUP.threeDayFullBody), isUnderHeader: true },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

export const FromTheGroup = meta.story({
  parameters: { board: "19-preview" },
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Full body two");
    await expect(await shown.findByText("Equipment")).toBeVisible();
    await expect(shown.getByText("In this group")).toBeVisible();
    await expect(shown.queryByRole("button", { name: "Add to group" })).toBeNull();
    await expect(shown.getByRole("link", { name: "Open in Routines" })).toBeInTheDocument();
  },
});
export const PhoneFromTheGroup = meta.story({
  ...FromTheGroup.input,
  parameters: { board: "20-phone-preview" },
  globals: PHONE,
});
export const TabletFromTheGroup = meta.story({
  parameters: { board: "69-720-preview" },
  globals: { viewport: { value: "w720" } },
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Full body one");
    await expect(await shown.findByText("Equipment")).toBeVisible();
  },
});
export const Closed = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await FromTheGroup.input.play?.(context);
    await userEvent.click(canvas.getByRole("button", { name: "Close preview" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Full body two" })).toHaveFocus(),
    );
    await expect(canvas.queryByRole("complementary")).toBeNull();
  },
});

export const FromTheLibrary = meta.story({
  parameters: { board: "17-lib-preview" },
  play: async ({ canvas }) => {
    const library = await openLibrary(canvas);
    await userEvent.click(await library.findByRole("button", { name: "Twelve-station circuit" }));
    const shown = await previewShown(canvas, "Twelve-station circuit");
    await expect(await shown.findByText("Equipment")).toBeVisible();
    await expect(shown.getByRole("button", { name: "Add to group" })).toBeVisible();
  },
});
export const PhoneFromTheLibrary = meta.story({
  ...FromTheLibrary.input,
  parameters: { board: "18-phone-lib-preview" },
  globals: PHONE,
});
// Added from here, it says so where its button was, which keeps focus.
export const AddedFromPreview = meta.story({
  play: async (context) => {
    const { canvas } = context;
    await FromTheLibrary.input.play?.(context);
    const shown = await previewShown(canvas, "Twelve-station circuit");
    await userEvent.click(shown.getByRole("button", { name: "Add to group" }));
    await expect(routinesShown(canvas).at(-1)).toBe("Twelve-station circuit");
    await waitFor(() => expect(shown.getByText("In this group").parentElement).toHaveFocus());
  },
});

// What keeps a routine from being ready, with its steps to see it in.
export const Review = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerRotation) },
  parameters: { board: "35-review" },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Review routine" }));
    const shown = await previewShown(canvas, "Lower body two");
    await expect(await shown.findByText("Not ready to use yet")).toBeVisible();
    await expect(shown.getByText("Add an exercise to series 1.")).toBeVisible();
  },
});
export const PhoneReview = meta.story({
  ...Review.input,
  parameters: { board: "36-phone-review" },
  globals: PHONE,
});
export const ReviewClosed = meta.story({
  args: { at: editorOf(GROUP.upperAndLowerRotation) },
  play: async (context) => {
    await Review.input.play?.(context);
    const { canvas } = context;
    await userEvent.click(canvas.getByRole("button", { name: "Close preview" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Review routine" })).toHaveFocus(),
    );
  },
});
export const Retired = meta.story({
  args: { at: editorOf(GROUP.strengthBasics) },
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Upper body two");
    await expect(await shown.findByText(/It can't be added to others/)).toBeVisible();
  },
});

export const Mixed = meta.story({
  args: { at: editorOf(GROUP.mixedConditioning) },
  parameters: { board: "53-mixed-preview" },
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Kettlebells and cardio");
    await expect(await shown.findByText("Muscle information is incomplete")).toBeVisible();
    await expect(shown.getByText(/^Activities without working sets/)).toHaveTextContent(
      "Activities without working sets: Indoor rowing and Running.",
    );
  },
});
export const PhoneMixed = meta.story({
  ...Mixed.input,
  parameters: { board: "54-phone-mixed-preview" },
  globals: PHONE,
});
