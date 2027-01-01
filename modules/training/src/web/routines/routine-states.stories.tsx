import { delay, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { failure } from "../exercises-page.fixtures.tsx";
import {
  DESKTOP,
  focusByKeyboard,
  FRAME,
  fromList,
  GET,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  ROUTINES,
  routinesApi,
  type Canvas,
} from "./routines-page.fixtures.tsx";

// One routine on its way or failing, and each control hovered and focused.

const meta = preview.meta({
  title: "Training/Routines/States",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  args: { entries: [fromList("Pull day with notes")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

export const RoutineLoading = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link", { name: "All routines" })).toBeVisible();
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});

// Left out of the list, one of Wellkin's still opens from a link: a reader can't finish it.
export const NotReady = meta.story({
  args: { entries: [pageOf("Full body two")] },
  beforeEach: ({ msw }) => {
    msw.use(
      ...routinesApi(
        ROUTINES.map(({ full, summary }) =>
          full.name === "Full body two"
            ? { full: { ...full, ready: false }, summary: { ...summary, ready: false } }
            : { full, summary },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Full body two");
    await expect(canvas.getByText("This routine isn't ready to use yet.")).toBeVisible();
    await expect(canvas.queryByText(/details missing/)).toBeNull();
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
  },
});
export const PhoneNotReady = meta.story({ ...NotReady.input, globals: PHONE });

let isDown = true;
export const RoutineFailed = meta.story({
  beforeEach: ({ msw }) => {
    isDown = true;
    msw.use(http.post(GET, () => (isDown ? failure("internal", 500) : undefined)));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});

export const RoutineRetried = meta.story({
  ...RoutineFailed.input,
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole("button", { name: "Try again" });
    isDown = false;
    await userEvent.click(retry);
    await opened(canvas, "Pull day with notes");
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});

const row = (canvas: Canvas) => canvas.findByRole("link", { name: "Easy run" });
const LIST_PAGE = { entries: ["/training/routines"] };
export const RowHovered = meta.story({
  args: LIST_PAGE,
  play: async ({ canvas }) => hoverForShot(await row(canvas)),
});
export const RowFocused = meta.story({
  args: LIST_PAGE,
  play: async ({ canvas }) => focusByKeyboard(await row(canvas)),
});

const nextButton = (canvas: Canvas) => canvas.findByRole("button", { name: "Next routine" });
export const PagingHovered = meta.story({
  play: async ({ canvas }) => {
    await opened(canvas, "Pull day with notes");
    await hoverForShot(await nextButton(canvas));
  },
});
export const PagingFocused = meta.story({
  play: async ({ canvas }) => {
    await opened(canvas, "Pull day with notes");
    await focusByKeyboard(await nextButton(canvas));
  },
});

const viewSets = (canvas: Canvas) => canvas.findByRole("button", { name: "View sets" });
export const ViewSetsHovered = meta.story({
  args: { entries: [pageOf("Pull day with notes")] },
  play: async ({ canvas }) => hoverForShot(await viewSets(canvas)),
});
export const ViewSetsFocused = meta.story({
  args: { entries: [pageOf("Pull day with notes")] },
  play: async ({ canvas }) => focusByKeyboard(await viewSets(canvas)),
});

/**
 * The card after the steps on a phone, which opens the next routine. Its name comes with the list,
 * which can load after the routine.
 */
async function nextCard(canvas: Canvas) {
  const card = (await canvas.findByText("Next")).closest("div");
  if (card === null) throw new Error("The next routine has no card");
  return within(card).getByRole("link");
}
export const NextCardHovered = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => hoverForShot(await nextCard(canvas)),
});
export const NextCardFollowed = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => {
    const next = await nextCard(canvas);
    const name = next.textContent;
    await userEvent.click(next);
    await opened(canvas, name);
    await expect(
      canvas.queryByRole("heading", { level: 2, name: "Pull day with notes" }),
    ).toBeNull();
  },
});
export const NextCardFocused = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => focusByKeyboard(await nextCard(canvas)),
});
