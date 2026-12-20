// UI_COMPOSITION.md section 3, narrow screens, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image at 390 wide: its play leaves the screen
// as shot.
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";
import { goalHandlers, weightGoalAt, weightTrend } from "./weight.fixtures.ts";

// Ada's weight easing down toward an active goal started in January: a goal's page, one level
// below Goals' list.
const weightGoal = weightGoalAt("2026-02-27T07:30:00.000Z");

const meta = preview.meta({
  title: "Guide/3 App frame and navigation/Narrow screens",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile1" } },
  args: { path: `/goals/${weightGoal.id}` },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's own.
    msw.use(...goalHandlers(weightGoal, weightTrend), ...frameHandlers());
  },
});

/** Waits for Ada's weight goal, a page below Goals' list. */
const goalShown = (canvas: ReturnType<typeof within>) =>
  canvas.findByRole(
    "heading",
    { level: 2, name: "At or below 80.0 kg" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );

/**
 * A goal's page on a narrow screen: the rail stays in reach at the side, and above the goal a back
 * link names where it leads, Goals, the page's one parent.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await goalShown(canvas);
    await expect(canvas.getByRole("navigation", { name: "Main" })).toBeVisible();
    const back = within(canvas.getByRole("main")).getByRole("link", { name: "Goals" });
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute("href", "/goals");
  },
});

/**
 * Avoid: a page below a module's top level with no visible way back. Only the browser's own back,
 * or knowing to choose the Active tab, leads Ada back to her goals. The page is the app's own with
 * its back link hidden.
 */
export const AvoidNoWayBack = meta.story({
  play: async ({ canvas }) => {
    await goalShown(canvas);
    const back = within(canvas.getByRole("main")).getByRole("link", { name: "Goals" });
    back.hidden = true;
    await expect(back).not.toBeVisible();
  },
});
