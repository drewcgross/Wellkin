// UI_COMPOSITION.md section 3, narrow screens, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image at 390 wide: its play leaves the screen
// as shot.
import { goalEventsOf, goalOf, goalPage, metricList, pointOf } from "@wellkin/goals/seed";
import { HttpResponse, http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities";
const WEIGHT = "modules.biometrics.weight";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

// Ada's weight easing down over the 90 days before the story clock's Mar 1, 2026, toward an
// active goal started in January: a goal's page, one level below Goals' list.
const points = [
  pointOf(WEIGHT, 84.2, "2025-12-10T07:30:00.000Z"),
  pointOf(WEIGHT, 83.4, "2026-01-09T07:30:00.000Z"),
  pointOf(WEIGHT, 82.9, "2026-02-08T07:30:00.000Z"),
  pointOf(WEIGHT, 81.6, "2026-02-27T07:30:00.000Z"),
];
const started = "2026-01-05T08:00:00.000Z";
const weightGoal = goalOf(WEIGHT, "at_most", 80, started, {
  deadline: "2026-06-30",
  progress: {
    available: true,
    current: pointOf(WEIGHT, 81.6, "2026-02-27T07:30:00.000Z"),
    remaining: { value: 1.6, unit: "kg" },
    met: false,
    firstMetAt: null,
  },
});

const goalHandlers = () => [
  http.post(`${API}/core/metrics/list`, () =>
    ok({ items: metricList().items.filter(({ id }) => id === WEIGHT) }),
  ),
  http.post(`${API}/modules/goals/getGoal`, () => ok(weightGoal)),
  http.post(`${API}/modules/goals/listGoals`, async ({ request }) =>
    ok(
      field(await request.json(), "state") === weightGoal.state ? goalPage(weightGoal) : goalPage(),
    ),
  ),
  http.post(`${API}/modules/goals/goalHistory`, () =>
    ok(
      goalEventsOf({
        kind: "created",
        at: started,
        target: { value: 80, unit: "kg" },
        deadline: "2026-06-30",
      }),
    ),
  ),
  http.post(`${API}/modules/goals/goalValues`, async ({ request }) => {
    const from = field(await request.json(), "from");
    return ok(points.filter(({ takenAt }) => from === undefined || takenAt >= from));
  }),
];

const meta = preview.meta({
  title: "Guide/3 App frame and navigation/Narrow screens",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "mobile1" } },
  args: { path: `/goals/${weightGoal.id}` },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's own.
    msw.use(...goalHandlers(), ...frameHandlers());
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
