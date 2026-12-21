import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast, ClockProvider } from "@wellkin/core/web";
import { delay, HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { goalsMessages } from "../../messages.ts";
import { goalOf, goalPage, metricList, pointOf } from "../../seed.ts";
import { NewGoalPage } from "./new-goal-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

const API = "/api/capabilities";
const CREATE_GOAL = `${API}/modules/goals/createGoal`;
const WEIGHT = "modules.biometrics.weight";
const BODY_FAT = "modules.biometrics.body-fat";
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...goalsMessages } });

// Where the page navigates to, so a story can see it arrive.
function Destination() {
  return <h1>Goals list</h1>;
}

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/goals/new", Component: NewGoalPage },
      { path: "/goals", Component: Destination },
    ]),
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={storyClock}>
          <TextProvider render={renderText}>
            <RouterProvider router={router} />
            <Toaster />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

/** What the stories' API received, reset by `api` before each story. */
const sent: { createGoal: unknown[] } = { createGoal: [] };

const ok = (value: unknown, status = 200) => HttpResponse.json({ ok: true, value }, { status });
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });

// The page composes general capabilities: the metrics, each one's latest value through its own
// values capability, and the active goals. Weight has a latest value; body fat also has an active
// goal; waist has neither.
const latest: Record<string, ReturnType<typeof pointOf>> = {
  [WEIGHT]: pointOf(WEIGHT, 83.5, "2026-02-28T20:00:00.000Z"),
  [BODY_FAT]: pointOf(BODY_FAT, 22.4, "2026-02-27T08:00:00.000Z"),
};
const activeGoals = goalPage(goalOf(BODY_FAT, "at_most", 20, "2026-02-01T08:00:00.000Z"));
const valuesBody = z.object({ metricId: z.string(), last: z.literal(1) });

/** A fake of the Goals API; `answer` overrides the answer to each `createGoal`. */
function api(
  prefs: typeof metric | typeof imperial,
  answer?: (attempt: number) => Response | Promise<Response>,
): HttpHandler[] {
  sent.createGoal = [];
  return [
    http.post(`${API}/core/prefs/get`, () => ok(prefs)),
    http.post(`${API}/core/metrics/list`, () => ok(metricList())),
    http.post(`${API}/modules/goals/listGoals`, () => ok(activeGoals)),
    http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
      const { metricId } = valuesBody.parse(await request.json());
      const point = latest[metricId];
      return ok(point ? [point] : []);
    }),
    http.post(CREATE_GOAL, async ({ request }) => {
      sent.createGoal.push(await request.json());
      if (answer) return answer(sent.createGoal.length);
      await delay(200);
      return ok(goalOf(WEIGHT, "at_most", 82, "2026-03-01T08:00:00.000Z"), 201);
    }),
  ];
}

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const meta = preview.meta({
  title: "Goals/New goal",
  component: RoutedPage,
  args: { path: "/goals/new" },
  beforeEach: () => () => toast.dismissAll(),
});

// Each measurement shows its latest value; one with an active goal cannot take another.
export const ChooseMeasurement = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 2, name: "New goal" });
    const weight = canvas.getByRole("radio", { name: "Weight" });
    await expect(weight).toBeEnabled();
    await expect(weight).toHaveAccessibleDescription("Latest 83.5 kg, Mar 1");
    const bodyFat = canvas.getByRole("radio", { name: "Body fat" });
    await expect(bodyFat).toBeDisabled();
    await expect(bodyFat).toHaveAccessibleDescription("Already has an active goal");
    await expect(canvas.getByRole("radio", { name: "Waist" })).toHaveAccessibleDescription(
      "No readings yet",
    );
    // The rest of the form waits for a measurement.
    await expect(canvas.queryByRole("textbox", { name: "Target" })).toBeNull();
  },
});

// A target below the latest value implies "at or below"; the user can override it. The goal is
// sent in the user's unit with a fresh id, then the list opens.
export const SetAGoal = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Weight" }));
    const target = canvas.getByRole("textbox", { name: "Target" });
    await expect(canvas.getByText("lb")).toBeVisible();
    await userEvent.type(target, "175");
    const atMost = canvas.getByRole("radio", { name: "At or below the target" });
    await expect(atMost).toBeChecked();
    const direction = canvas.getByRole("group", { name: "Direction" });
    await expect(direction).toHaveAccessibleDescription(
      "Your latest is 184.1 lb, so this goal is to get to or below the target. Change it if that's wrong.",
    );
    await userEvent.click(canvas.getByRole("radio", { name: "At or above the target" }));
    await userEvent.click(atMost);
    await fireEvent.change(canvas.getByLabelText("Deadline (optional)"), {
      target: { value: "2099-06-30" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));

    await expect(await canvas.findByRole("heading", { name: "Goals list" })).toBeVisible();
    await waitFor(() => expect(within(toastRegion()).getByText("Goal set")).toBeVisible());
    await expect(sent.createGoal).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        metricId: WEIGHT,
        kind: "reach",
        direction: "at_most",
        target: { value: 175, unit: "lb" },
        deadline: "2099-06-30",
      },
    ]);
  },
});

// Without readings there is nothing to infer from, so the user chooses the direction.
export const NoReadingsChooseDirection = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Waist" }));
    await userEvent.type(canvas.getByRole("textbox", { name: "Target" }), "85");
    const direction = canvas.getByRole("group", { name: "Direction" });
    await expect(direction).toHaveAccessibleDescription(
      "Choose whether to stay at or below, or at or above, the target.",
    );
    await expect(within(direction).getByRole("radio", { name: /below/ })).not.toBeChecked();
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));
    await expect(direction).toHaveAccessibleDescription(
      "Choose whether to stay at or below, or at or above, the target. Choose a direction.",
    );
    await expect(sent.createGoal).toEqual([]);
  },
});

// A target outside the metric's range, or a past deadline, is caught before sending.
export const InvalidDraft = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Set goal" }));
    await expect(canvas.getByRole("group", { name: "Measurement" })).toHaveAccessibleDescription(
      "Choose a measurement.",
    );
    await userEvent.click(canvas.getByRole("radio", { name: "Weight" }));
    await userEvent.type(canvas.getByRole("textbox", { name: "Target" }), "1000");
    await fireEvent.change(canvas.getByLabelText("Deadline (optional)"), {
      target: { value: "2020-01-01" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));
    await expect(canvas.getByRole("textbox", { name: "Target" })).toHaveAccessibleDescription(
      "Enter a target from 44.1 lb to 881.8 lb.",
    );
    await expect(canvas.getByLabelText("Deadline (optional)")).toHaveAccessibleDescription(
      "Choose today or a later date.",
    );
    await expect(sent.createGoal).toEqual([]);
  },
});

// The server's rules show inline on their fields, e.g. a goal set elsewhere meanwhile.
export const ServerRuleViolation = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(metric, () =>
        failure("rule_violation", 422, {
          violations: [{ field: "metricId", rule: "already_active" }],
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Weight" }));
    await userEvent.type(canvas.getByRole("textbox", { name: "Target" }), "80");
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "Measurement" })).toHaveAccessibleDescription(
        "Already has an active goal",
      ),
    );
  },
});

// A failure that is not about a field is a toast; Retry resends the same goal, id included.
export const RetryAfterFailure = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(metric, (attempt) =>
        attempt === 1
          ? failure("internal", 500)
          : ok(goalOf(WEIGHT, "at_most", 80, "2026-03-01T08:00:00.000Z"), 201),
      ),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Weight" }));
    await userEvent.type(canvas.getByRole("textbox", { name: "Target" }), "80");
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));
    const region = toastRegion();
    await userEvent.click(await within(region).findByRole("button", { name: "Retry" }));
    await expect(await canvas.findByRole("heading", { name: "Goals list" })).toBeVisible();
    await expect(sent.createGoal).toHaveLength(2);
    await expect(sent.createGoal[1]).toEqual(sent.createGoal[0]);
  },
});

// A scale metric takes a whole-number target on its scale, with no unit shown: a fraction is
// caught inline, and the target is sent in the scale's unit.
export const ScaleTarget = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Pain" }));
    const target = canvas.getByRole("textbox", { name: "Target" });
    await expect(target).toHaveAttribute("inputmode", "numeric");
    await userEvent.type(target, "2.5");
    await userEvent.click(canvas.getByRole("radio", { name: "At or below the target" }));
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));
    await expect(target).toHaveAccessibleDescription(/Enter a whole number from 0 to 10\./);
    await expect(sent.createGoal).toEqual([]);

    await userEvent.clear(target);
    await userEvent.type(target, "3");
    await userEvent.click(canvas.getByRole("button", { name: "Set goal" }));

    await expect(await canvas.findByRole("heading", { name: "Goals list" })).toBeVisible();
    await expect(sent.createGoal).toMatchObject([
      { metricId: "modules.biometrics.pain", target: { value: 3, unit: "scale:0-10" } },
    ]);
  },
});

// A focused task: leaving with a choice made asks first, while Cancel discards and leaves at once
// for where the task started, Goals when opened from its address.
export const LeavingAsksCancelDoesNot = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Weight" }));
    await userEvent.click(canvas.getByRole("link", { name: "Goals" }));
    const warning = await within(document.body).findByRole("alertdialog", {
      name: "Discard unsaved changes?",
    });
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await expect(canvas.getByRole("radio", { name: "Weight" })).toBeChecked();

    const cancel = canvas.getByRole("link", { name: "Cancel" });
    await expect(cancel).toHaveAttribute("href", "/goals");
    await userEvent.click(cancel);
    await expect(await canvas.findByRole("heading", { name: "Goals list" })).toBeVisible();
    await expect(within(document.body).queryByRole("alertdialog")).toBeNull();
  },
});
