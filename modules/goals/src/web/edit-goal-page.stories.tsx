import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { goalsMessages } from "../../messages.ts";
import { goalOf } from "../../seed.ts";
import { EditGoalPage } from "./edit-goal-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const WEIGHT = "modules.biometrics.weight";

const metric = {
  unitSystem: "metric",
  timeZone: "UTC",
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;
type Prefs = typeof metric | typeof imperial;

const METRICS = {
  items: [
    {
      id: WEIGHT,
      name: "Weight",
      dimension: "mass",
      canonicalUnit: "kg",
      precision: { kg: 0.1, lb: 0.1 },
      limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
      kind: "level",
      values: "modules.biometrics.metricValues",
    },
  ],
};

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...goalsMessages } });

// Where the page navigates to, so a story can see it arrive.
function GoalDestination() {
  return <h1>Goal {useParams().id}</h1>;
}
type Goal = ReturnType<typeof goalOf>;

function RoutedPage({ goalId }: { goalId: string }) {
  const router = createMemoryRouter(
    [
      { path: "/goals/:id/edit", Component: EditGoalPage },
      { path: "/goals/:id", Component: GoalDestination },
      { path: "/goals", element: <h1>Goals</h1> },
    ],
    { initialEntries: [`/goals/${goalId}/edit`] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failed = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const editBody = z.looseObject({ id: z.string(), expectedVersion: z.number() });

/**
 * A fake Goals API over one goal: serves it and records each edit; `editAnswer` overrides how
 * edits are answered.
 */
function fakeApi(prefs: Prefs, stored: Goal, editAnswer?: () => Response) {
  const requests: unknown[] = [];
  let current = stored;
  let reads = 0;
  return {
    requests,
    /** How many times the goal has been read. */
    reads: () => reads,
    replace: (goal: Goal) => {
      current = goal;
    },
    handlers: [
      http.post(`${API}/core/prefs/get`, () => ok(prefs)),
      http.post(`${API}/core/metrics/list`, () => ok(METRICS)),
      http.post(`${API}/modules/goals/getGoal`, () => {
        reads += 1;
        return ok(current);
      }),
      http.post(`${API}/modules/goals/editGoal`, async ({ request }) => {
        const body = editBody.parse(await request.json());
        requests.push(body);
        if (editAnswer) return editAnswer();
        current = { ...current, version: current.version + 1 };
        return ok(current);
      }),
    ],
  };
}

const goal = goalOf(WEIGHT, "at_most", 82, "2026-01-05T08:00:00.000Z", {
  deadline: "2099-03-31",
  version: 2,
});

const meta = preview.meta({
  title: "Goals/Edit a goal",
  component: RoutedPage,
  args: { goalId: goal.id },
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

let api = fakeApi(metric, goal);

async function openForm(canvas: ReturnType<typeof within>) {
  return canvas.findByRole("form", { name: "Edit goal" });
}

// The form opens with the goal as set, in the user's unit; the direction is shown but fixed.
// Only changed fields are sent, against the version shown, then the goal's page opens.
export const EditTargetAndDeadline = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(imperial, goal);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    await expect(within(form).getByText("Weight")).toBeVisible();
    const target = within(form).getByRole("textbox", { name: "Target" });
    await expect(target).toHaveValue("180.8");
    await expect(within(form).getByText("At or below the target")).toBeVisible();
    await expect(within(form).queryByRole("radio")).toBeNull();
    const deadline = within(form).getByLabelText("Deadline (optional)");
    await expect(deadline).toHaveValue("2099-03-31");

    await userEvent.clear(target);
    await userEvent.type(target, "176");
    await userEvent.clear(deadline);
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await within(toastRegion()).findByText("Goal updated");
    await expect(api.requests).toEqual([
      { id: goal.id, expectedVersion: 2, target: { value: 176, unit: "lb" }, deadline: null },
    ]);
    await expect(await canvas.findByRole("heading", { name: `Goal ${goal.id}` })).toBeVisible();
  },
});

// Saving with nothing changed sends nothing and goes back to the goal.
export const NothingChanged = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await expect(await canvas.findByRole("heading", { name: `Goal ${goal.id}` })).toBeVisible();
    await expect(api.requests).toEqual([]);
  },
});

// The common mistakes are caught before a round trip.
export const InvalidFields = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    const target = within(form).getByRole("textbox", { name: "Target" });
    await userEvent.clear(target);
    await userEvent.type(target, "500");
    const deadline = within(form).getByLabelText("Deadline (optional)");
    await userEvent.clear(deadline);
    await userEvent.type(deadline, "2020-01-01");

    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await expect(target).toHaveAccessibleDescription("Enter a target from 20.0 kg to 400.0 kg.");
    await expect(deadline).toHaveAccessibleDescription(
      "Leave empty for no deadline. Choose today or a later date.",
    );
    await expect(api.requests).toEqual([]);
  },
});

// A rule the server enforces is shown inline on its field, never as a toast.
export const RuleViolation = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal, () =>
      failed("rule_violation", 422, { violations: [{ field: "deadline", rule: "in_past" }] }),
    );
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    const deadline = within(form).getByLabelText("Deadline (optional)");
    await userEvent.clear(deadline);
    await userEvent.type(deadline, "2099-01-01");

    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(deadline).toHaveAccessibleDescription(
        "Leave empty for no deadline. Choose today or a later date.",
      ),
    );
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
  },
});

// Saving over a newer version offers a reload, which refills the form with the newer goal.
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal, () => failed("conflict", 409, { currentVersion: 3 }));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    const target = within(form).getByRole("textbox", { name: "Target" });
    await userEvent.clear(target);
    await userEvent.type(target, "79");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await within(region).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    api.replace({ ...goal, target: { value: 78, unit: "kg" }, deadline: "2099-06-30", version: 3 });
    await userEvent.click(within(region).getByRole("button", { name: "Reload" }));

    // The newer deadline comes in; the target the user typed stays.
    await waitFor(() =>
      expect(within(form).getByLabelText("Deadline (optional)")).toHaveValue("2099-06-30"),
    );
    await expect(within(form).getByRole("textbox", { name: "Target" })).toHaveValue("79");
  },
});

// A newer version loaded while the user types, as on returning to the window, never replaces
// their input: saving finds the change and offers Reload, which brings in the newer goal and keeps
// what the user typed.
export const ChangedWhileEditing = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal, () => failed("conflict", 409, { currentVersion: 3 }));
    msw.use(...api.handlers);
    return () => focusManager.setFocused(undefined);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    const target = within(form).getByRole("textbox", { name: "Target" });
    await userEvent.clear(target);
    await userEvent.type(target, "79");

    api.replace({ ...goal, target: { value: 78, unit: "kg" }, deadline: "2099-06-30", version: 3 });
    const reads = api.reads();
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await waitFor(() => expect(api.reads()).toBeGreaterThan(reads));
    await expect(canvas.getByRole("textbox", { name: "Target" })).toHaveValue("79");

    await userEvent.click(within(form).getByRole("button", { name: "Save" }));
    const region = toastRegion();
    await userEvent.click(await within(region).findByRole("button", { name: "Reload" }));
    // The newer deadline comes in; the target the user typed stays.
    await waitFor(() =>
      expect(within(form).getByLabelText("Deadline (optional)")).toHaveValue("2099-06-30"),
    );
    await expect(within(form).getByRole("textbox", { name: "Target" })).toHaveValue("79");
  },
});

// A Reload that fails says so and offers Retry, and the form keeps what the user typed.
export const ReloadFails = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal, () => failed("conflict", 409, { currentVersion: 3 }));
    msw.use(...api.handlers);
  },
  play: async ({ canvas, msw }) => {
    const form = await openForm(canvas);
    const target = within(form).getByRole("textbox", { name: "Target" });
    await userEvent.clear(target);
    await userEvent.type(target, "79");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));
    const region = toastRegion();
    const reload = await within(region).findByRole("button", { name: "Reload" });

    msw.use(http.post(`${API}/modules/goals/getGoal`, () => failed("unavailable", 503)));
    await userEvent.click(reload);
    await expect(await within(region).findByRole("button", { name: "Retry" })).toBeVisible();
    await expect(target).toHaveValue("79");
  },
});

// A focused task: Save and Cancel end the form, Cancel back to the goal's page by default.
// Closing, which can't be undone, is on the goal's page, never beside Save.
export const Actions = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openForm(canvas);
    await expect(within(form).getByText("Weight")).toBeVisible();
    await expect(
      within(form)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Save"]);
    await expect(within(form).getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      `/goals/${goal.id}`,
    );
  },
});

// A closed goal can't be edited: the editor leaves for Goals, in its place in history, and an
// error toast says why.
export const ClosedGoal = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, { ...goal, state: "closed", closedAt: "2026-02-01T08:00:00.000Z" });
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Goals" });
    await expect(canvas.queryByRole("form")).toBeNull();
    const toasts = within(toastRegion()).getAllByRole("listitem");
    await expect(toasts.map((item) => item.textContent)).toEqual([
      expect.stringContaining("This goal is closed, so it can't be changed."),
    ]);
  },
});

// While the metric's module is unavailable the goal can't be edited: the editor leaves for Goals
// and an error toast says why.
export const MetricUnavailable = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, { ...goal, progress: { available: false } });
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Goals" });
    await expect(canvas.queryByRole("form")).toBeNull();
    const toasts = within(toastRegion()).getAllByRole("listitem");
    await expect(toasts.map((item) => item.textContent)).toEqual([
      expect.stringContaining("This goal's measurement is unavailable, so it can't be changed."),
    ]);
  },
});

export const NotFound = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(metric, goal);
    msw.use(
      http.post(`${API}/modules/goals/getGoal`, () => failed("not_found", 404)),
      ...api.handlers,
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Couldn't load this page");
  },
});
