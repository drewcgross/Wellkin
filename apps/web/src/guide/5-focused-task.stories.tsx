// UI_COMPOSITION.md section 5, Focused task, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { goalOf, goalPage, metricList, pointOf } from "@wellkin/goals/seed";
import type { TextDescriptor } from "@wellkin/core";
import {
  Button,
  ButtonLink,
  DashboardCardFrame,
  FormField,
  ModuleHeader,
  Select,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const NEW_GOAL = "/goals/new";
const WEIGHT = "modules.biometrics.weight";
const BODY_FAT = "modules.biometrics.body-fat";

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

// Weight and body fat each have a latest value to set a goal against; body fat already has an
// active goal, so New goal offers weight.
const latest: Record<string, ReturnType<typeof pointOf>> = {
  [WEIGHT]: pointOf(WEIGHT, 81.6, "2026-02-27T07:30:00.000Z"),
  [BODY_FAT]: pointOf(BODY_FAT, 22.5, "2026-02-26T07:30:00.000Z"),
};
const bodyFatGoal = goalOf(BODY_FAT, "at_most", 20, "2026-02-01T08:00:00.000Z");

/** What New goal reads: the metrics, each one's latest value, and the active goals. */
const newGoalHandlers = () => [
  http.post(`${API}/core/metrics/list`, () => ok(metricList())),
  http.post(`${API}/modules/goals/listGoals`, async ({ request }) =>
    ok(field(await request.json(), "state") === "active" ? goalPage(bodyFatGoal) : goalPage()),
  ),
  http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
    const point = latest[field(await request.json(), "metricId") ?? ""];
    return ok(point ? [point] : []);
  }),
];

const meta = preview.meta({
  title: "Guide/5 Page composition patterns/Focused task",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: NEW_GOAL },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's own.
    msw.use(...newGoalHandlers(), ...frameHandlers());
  },
});

/**
 * New goal, part filled in: a way back and a heading naming the task, then the fields in the order
 * Ada thinks of them, and Set goal with Cancel at the end. The rail recedes and Goals' tabs and New
 * goal leave, so nothing competes with the task; on a narrow screen the rail gives the task its
 * width and the actions stay at the bottom of the screen.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const task = await canvas.findByRole(
      "form",
      { name: "New goal" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.click(await within(task).findByRole("radio", { name: "Weight" }));
    await userEvent.type(within(task).getByRole("textbox", { name: "Target" }), "78");
    await expect(within(task).getByRole("radio", { name: "Weight" })).toBeChecked();
    await expect(within(task).getByRole("button", { name: "Set goal" })).toBeVisible();
    await expect(within(task).getByRole("link", { name: "Cancel" })).toBeVisible();
    await expect(canvas.queryByRole("navigation", { name: "Goals" })).toBeNull();
    await expect(canvas.queryByRole("link", { name: "New goal" })).toBeNull();
  },
});

const label = (key: string): TextDescriptor => ({ key });

// Goals' own tabs and New goal, left in place around the task.
const TABS = [
  { to: "/goals", label: label("modules.goals.tab.active"), count: 1 },
  { to: "/goals?tab=past", label: label("modules.goals.tab.past"), count: 0 },
];

/** New goal with Goals' navigation still around it and summaries beside it. */
function CrowdedTask() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={label("modules.goals.name")}
        tabs={TABS}
        currentTab="/goals"
        action={
          <ButtonLink to={NEW_GOAL} variant="secondary" className="shrink-0">
            <Plus aria-hidden className="size-5" />
            New goal
          </ButtonLink>
        }
      />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <form aria-label="New goal" className="flex max-w-xl flex-1 flex-col gap-4">
          <h2 className="text-3xl">New goal</h2>
          <label className="flex flex-col gap-1 font-semibold">
            Measurement
            <Select defaultValue="weight">
              <option value="weight">Weight</option>
              <option value="waist">Waist</option>
            </Select>
          </label>
          <FormField className="w-48" label={label("modules.goals.new.target")} unit="kg" />
          <FormField type="date" className="w-48" label={label("modules.goals.new.deadline")} />
          <div className="flex gap-3">
            <Button type="submit">Set goal</Button>
            <ButtonLink to="/goals" variant="secondary">
              Cancel
            </ButtonLink>
          </div>
        </form>
        <ul className="flex flex-col gap-4 lg:w-80">
          <li>
            <DashboardCardFrame title="Active goals">
              <p>Body fat at or below 20%</p>
              <p className="text-text-muted">2.5% to go</p>
            </DashboardCardFrame>
          </li>
          <li>
            <DashboardCardFrame title="Latest readings">
              <p>Weight 81.6 kg, Feb 27</p>
              <p>Body fat 22.5%, Feb 26</p>
            </DashboardCardFrame>
          </li>
        </ul>
      </div>
    </div>
  );
}

/**
 * Avoid: navigation or information competing with the task. Goals' tabs, New goal and the full rail
 * stay, and summaries sit beside the form, so Set goal is one thing among many and Ada's attention
 * is pulled away from the task she started.
 */
export const AvoidNavigationCompetingWithTheTask = meta.story({
  args: { page: <CrowdedTask /> },
  play: async ({ canvas }) => {
    const task = await canvas.findByRole("form", { name: "New goal" });
    await expect(within(task).getByRole("button", { name: "Set goal" })).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Goals" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "New goal" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Active goals" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Latest readings" })).toBeVisible();
  },
});
