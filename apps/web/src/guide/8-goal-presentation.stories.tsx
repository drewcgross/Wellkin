// UI_COMPOSITION_BEHAVIOUR.md section 8, Goal presentation, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { goalOf, goalPage, metricList, pointOf } from "@wellkin/goals/seed";
import { HttpResponse, http } from "msw";
import { type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { CircleCheck, CircleX } from "lucide-react";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities";
const WEIGHT = "modules.biometrics.weight";
const BODY_FAT = "modules.biometrics.body-fat";
const WAIST = "modules.biometrics.waist";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const started = "2026-01-05T08:00:00.000Z";
const latest = "2026-02-28T07:15:00.000Z";

// Three of Ada's goals before the story clock's Mar 1, 2026, one in each state the guide names: on
// the way, with a deadline ahead; met; and with its deadline passed, not met.
const goals = [
  goalOf(WEIGHT, "at_most", 80, started, {
    deadline: "2026-06-30",
    progress: {
      available: true,
      current: pointOf(WEIGHT, 81.6, latest),
      remaining: { value: 1.6, unit: "kg" },
      met: false,
      firstMetAt: null,
    },
  }),
  goalOf(BODY_FAT, "at_most", 23, started, {
    progress: {
      available: true,
      current: pointOf(BODY_FAT, 22.5, "2026-02-26T19:15:00.000Z"),
      remaining: null,
      met: true,
      firstMetAt: "2026-02-10T07:30:00.000Z",
    },
  }),
  goalOf(WAIST, "at_most", 86, started, {
    deadline: "2026-02-15",
    deadlinePassed: true,
    progress: {
      available: true,
      current: pointOf(WAIST, 88.5, latest),
      remaining: { value: 2.5, unit: "cm" },
      met: false,
      firstMetAt: null,
    },
  }),
];

const goalHandlers = () => [
  http.post(`${API}/core/metrics/list`, () => ok(metricList())),
  http.post(`${API}/modules/goals/listGoals`, () => ok(goalPage(...goals))),
  http.post(`${API}/modules/goals/goalValues`, () => ok([])),
];

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Goal presentation",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    msw.use(...goalHandlers(), ...frameHandlers());
  },
});

/**
 * Ada's goals in the terms she set: each target, where she is now and how far to go, and its
 * deadline. A met target and a passed deadline are stated as facts, never as a pass or a fail.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("1.6 kg to go", {}, { timeout: LAZY_LOAD_TIMEOUT_MS }),
    ).toBeVisible();
    await expect(await canvas.findByText("Target met, first on Feb 10")).toBeVisible();
    await expect(await canvas.findByText("Deadline passed, Feb 15")).toBeVisible();
  },
});

/** Goals' tabs, for the illustration drawn in the module's place. */
const GOALS_TABS: readonly ModuleTab[] = [
  { to: "/goals", label: { key: "modules.goals.tab.active" }, end: true },
  { to: "/goals?tab=past", label: { key: "modules.goals.tab.past" } },
];

/** Ada's goals judged: each a pass or a fail, in success and error colours. */
function PassOrFail() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.goals.name" }} tabs={GOALS_TABS} />
      <ul aria-label="Goals" className="flex max-w-3xl flex-col gap-3">
        <li className="card flex items-center justify-between gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg">Weight</h2>
            <p>At or below 80.0 kg</p>
          </div>
          <p className="text-text-muted">Not there yet</p>
        </li>
        <li className="card flex items-center justify-between gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg">Body fat</h2>
            <p>At or below 23.0%</p>
          </div>
          <p className="text-success flex items-center gap-2 font-semibold">
            <CircleCheck aria-hidden className="size-5" />
            Passed! Well done
          </p>
        </li>
        <li className="card flex items-center justify-between gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg">Waist</h2>
            <p>At or below 86.0 cm</p>
          </div>
          <p className="text-error flex items-center gap-2 font-semibold">
            <CircleX aria-hidden className="size-5" />
            Failed
          </p>
        </li>
      </ul>
    </div>
  );
}

/**
 * Avoid: a met goal or passed deadline as a pass or a fail. Body fat is "Passed! Well done" and
 * Waist "Failed", a verdict where the facts (target met on Feb 10; deadline passed Feb 15, 2.5 cm
 * to go) belong, and none says where Ada is now.
 */
export const AvoidPassOrFail = meta.story({
  args: { page: <PassOrFail /> },
  play: async ({ canvas }) => {
    const goalList = await canvas.findByRole("list", { name: "Goals" });
    await expect(within(goalList).getByText("Passed! Well done")).toBeVisible();
    await expect(within(goalList).getByText("Failed")).toBeVisible();
  },
});
