// UI_COMPOSITION_BEHAVIOUR.md section 6, Destructive and consequential actions, illustrated for the
// companion in docs/reference/ui-composition. Each story is one image: its play leaves the screen
// as shot.
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { goalEventsOf, goalOf, goalPage, metricList, pointOf } from "@wellkin/goals/seed";
import { ConfirmDialog, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { useEffect, useRef, useState } from "react";
import { expect, screen, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const WEIGHT = "modules.biometrics.weight";

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

// Ada's active weight goal, under way since late January, with her weigh-ins since: a goal worth
// keeping, so closing it, which can't be undone, is a consequence to confirm.
const points = [
  pointOf(WEIGHT, 84.6, "2026-01-20T07:30:00.000Z"),
  pointOf(WEIGHT, 84.0, "2026-02-05T07:30:00.000Z"),
  pointOf(WEIGHT, 83.5, "2026-02-27T07:30:00.000Z"),
];
const goal = goalOf(WEIGHT, "at_most", 82, "2026-01-20T08:00:00.000Z", {
  deadline: "2026-05-30",
  progress: {
    available: true,
    current: pointOf(WEIGHT, 83.5, "2026-02-27T07:30:00.000Z"),
    remaining: { value: 1.5, unit: "kg" },
    met: false,
    firstMetAt: null,
  },
});
const GOAL = `/goals/${goal.id}`;

/** What the goal's page reads. */
const goalHandlers = () => [
  http.post(`${API}/core/prefs/get`, () =>
    ok({
      unitSystem: "metric",
      timeZone: StoryTimeZone.London,
      ...StoryFormats.Default,
      version: 1,
    }),
  ),
  http.post(`${API}/core/metrics/list`, () => ok(metricList())),
  http.post(`${API}/modules/goals/getGoal`, () => ok(goal)),
  http.post(`${API}/modules/goals/listGoals`, async ({ request }) =>
    ok(field(await request.json(), "state") === "active" ? goalPage(goal) : goalPage()),
  ),
  http.post(`${API}/modules/goals/goalHistory`, () =>
    ok(
      goalEventsOf({
        kind: "created",
        at: "2026-01-20T08:00:00.000Z",
        target: { value: 82, unit: "kg" },
        deadline: "2026-05-30",
      }),
    ),
  ),
  http.post(`${API}/modules/goals/goalValues`, () => ok(points)),
];

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Destructive and consequential actions",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: GOAL },
  beforeEach: ({ msw }) => {
    msw.use(...goalHandlers(), ...frameHandlers());
  },
});

/** The goal's page, once it has loaded. */
const goalPageLoaded = (canvas: ReturnType<typeof within>) =>
  canvas.findByRole(
    "button",
    { name: "Actions for Weight goal" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );

/**
 * Closing Ada's weight goal, chosen from the goal's menu: the confirmation names the action and its
 * subject, says the goal moves to Past and can't be reopened or changed, and its button repeats
 * the action, Close goal. Cancel has focus: the easy path.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await goalPageLoaded(canvas));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Close goal" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Close this goal?" });
    await expect(confirm).toHaveTextContent(
      "It moves to the Past tab and can't be reopened or changed.",
    );
    await expect(within(confirm).getByRole("button", { name: "Close goal" })).toBeVisible();
    await expect(within(confirm).getByRole("button", { name: "Cancel" })).toHaveFocus();
  },
});

// The words of a confirmation that could be about anything.
const vagueText = createTextRenderer({
  bundled: { ...coreCatalogue, "guide.vague.title": "Are you sure?", "guide.vague.ok": "OK" },
});

/** Opens VagueConfirmation, once the goal's page has loaded. */
let askVaguely = () => {};

/** The goal's page, with a confirmation that names nothing. */
function VagueConfirmation() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement>(null);
  useEffect(() => {
    askVaguely = () => setOpen(true);
  }, []);
  return (
    <>
      <GuideApp path={GOAL} />
      <TextProvider render={vagueText}>
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          returnFocusTo={opener}
          title={{ key: "guide.vague.title" }}
          description={<span>This action can't be undone.</span>}
          confirmLabel={{ key: "guide.vague.ok" }}
          onConfirm={() => setOpen(false)}
        />
      </TextProvider>
    </>
  );
}

/**
 * Avoid: a vague "Are you sure?". Closing the goal asks only that, with OK to confirm: it doesn't
 * say what would happen, to which goal, or that a closed goal can't be reopened.
 */
export const AvoidVagueAreYouSure = meta.story({
  render: () => <VagueConfirmation />,
  play: async ({ canvas }) => {
    await goalPageLoaded(canvas);
    askVaguely();
    const confirm = await screen.findByRole("alertdialog", { name: "Are you sure?" });
    await expect(within(confirm).getByRole("button", { name: "OK" })).toBeVisible();
    await expect(confirm).not.toHaveTextContent("goal");
  },
});
