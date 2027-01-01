import { delay, http } from "msw";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../../.storybook/shoot-hover.ts";
import { failure } from "../../exercises-page.fixtures.tsx";
import {
  type Canvas,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  PHONE,
} from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import {
  editorOf,
  GET_ROUTINE,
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
    // It takes the library's place: never a sheet over a sheet.
    await expect(screen.queryAllByRole("dialog").length).toBeLessThanOrEqual(1);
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
    await expect(shown.getByText(/^Indoor rowing and Running\./)).toBeVisible();
    await expect(
      shown.getByText("Activities without working sets: Indoor rowing and Running."),
    ).toBeVisible();
  },
});
export const PhoneMixed = meta.story({
  ...Mixed.input,
  parameters: { board: "54-phone-mixed-preview" },
  globals: PHONE,
});

export const Loading = meta.story({
  beforeEach: ({ msw }) => msw.use(http.post(GET_ROUTINE, () => delay("infinite"))),
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Full body two");
    await expect(await shown.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});
export const PhoneLoading = meta.story({ ...Loading.input, globals: PHONE });
export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => msw.use(http.post(GET_ROUTINE, () => failure("internal", 500))),
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Full body two");
    await expect(await shown.findByRole("button", { name: "Try again" })).toBeVisible();
    await expect(shown.getByText("In this group")).toBeVisible();
  },
});
export const PhoneLoadFailed = meta.story({ ...LoadFailed.input, globals: PHONE });

/** A control of the preview opened from the library, by its name. */
const control = async (canvas: Canvas, name: string) => {
  const library = await openLibrary(canvas);
  await userEvent.click(await library.findByRole("button", { name: "Core basics" }));
  const shown = await previewShown(canvas, "Core basics");
  await shown.findByText("Equipment");
  return shown.getByRole(name === "Open in Routines" ? "link" : "button", { name });
};
export const CloseHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await control(canvas, "Close preview")),
});
export const CloseFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await control(canvas, "Close preview")),
});
export const BackHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await control(canvas, "Routine library")),
});
export const BackFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await control(canvas, "Routine library")),
});
export const AddHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await control(canvas, "Add to group")),
});
export const AddFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await control(canvas, "Add to group")),
});
export const OpenHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await control(canvas, "Open in Routines")),
});
export const OpenFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await control(canvas, "Open in Routines")),
});
