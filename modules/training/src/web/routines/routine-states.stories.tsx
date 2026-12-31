import { delay, http } from "msw";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { failure } from "../exercises-page.fixtures.tsx";
import {
  DESKTOP,
  FRAME,
  fromList,
  GET,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  routinesApi,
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

type Canvas = Parameters<typeof opened>[0];

/** Moves the keyboard's focus to `element`, so that its focus ring shows. */
async function focusByKeyboard(element: HTMLElement) {
  await userEvent.tab();
  element.focus();
  await expect(element).toHaveFocus();
}

export const RoutineLoading = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link", { name: "All routines" })).toBeVisible();
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});

export const RoutineFailed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(GET, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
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

/** The card after the steps on a phone, which opens the next routine. */
async function nextCard(canvas: Canvas) {
  await opened(canvas, "Pull day with notes");
  const link = canvas.getAllByRole("link").at(-1);
  await expect(link?.closest("div")).toHaveTextContent(/^Next/);
  if (link === undefined) throw new Error("The page has no links");
  return link;
}
export const NextCardHovered = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => hoverForShot(await nextCard(canvas)),
});
export const NextCardFocused = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => focusByKeyboard(await nextCard(canvas)),
});
