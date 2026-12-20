import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock, formatDateAsOf } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { goalsMessages } from "../../messages.ts";
import { goalEventsOf, goalOf, goalPage, metricList, pointOf } from "../../seed.ts";
import { GoalDetailPage } from "./goal-detail-page.tsx";
import { GoalsLayout } from "./goals-layout.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const WEIGHT = "modules.biometrics.weight";
const BODY_FAT = "modules.biometrics.body-fat";
const TIME_ZONE = StoryTimeZone.London;
const metric = {
  unitSystem: "metric",
  timeZone: TIME_ZONE,
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;
const METRICS = { items: metricList().items.filter(({ id }) => id === WEIGHT) };

// The chart's ranges end at the injected now, so fixtures are placed relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const clock = fixedClock(NOW);
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const daysAhead = (days: number) => daysAgo(-days).slice(0, 10);
// As the page writes them: the year dropped for a date in the clock's year.
const dateOf = (iso: string) => formatDateAsOf(new Date(iso), metric, NOW);

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...goalsMessages } });

function GoalsList() {
  return <h2>Goal list</h2>;
}

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/goals",
        Component: GoalsLayout,
        children: [
          { path: "/goals", Component: GoalsList },
          { path: "/goals/:id", Component: GoalDetailPage },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={clock}>
          <TextProvider render={renderText}>
            <RouterProvider router={router} />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Goal = ReturnType<typeof goalOf>;
type Point = ReturnType<typeof pointOf>;
type Events = ReturnType<typeof goalEventsOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });
const valuesBody = z.object({ id: z.string(), from: z.string().optional() });

/** The Goals read API over one goal, its metric's `points` and its `history`. */
function api(
  prefs: typeof metric | typeof imperial,
  goal: Goal,
  points: Point[],
  history: Events,
): HttpHandler[] {
  return [
    http.post(`${API}/core/prefs/get`, () => ok(prefs)),
    http.post(`${API}/core/metrics/list`, () => ok(METRICS)),
    http.post(`${API}/modules/goals/getGoal`, () => ok(goal)),
    http.post(`${API}/modules/goals/listGoals`, async ({ request }) => {
      const { state } = z.object({ state: z.string() }).parse(await request.json());
      return ok(state === goal.state ? goalPage(goal) : goalPage());
    }),
    http.post(`${API}/modules/goals/goalHistory`, () => ok(history)),
    http.post(`${API}/modules/goals/goalValues`, async ({ request }) => {
      const { from } = valuesBody.parse(await request.json());
      return ok(points.filter(({ takenAt }) => from === undefined || takenAt >= from));
    }),
  ];
}

const startedAt = daysAgo(40);
const points = [
  pointOf(WEIGHT, 85.1, daysAgo(200)),
  pointOf(WEIGHT, 84.6, daysAgo(60)),
  pointOf(WEIGHT, 84.0, daysAgo(30)),
  pointOf(WEIGHT, 83.5, daysAgo(2)),
];
const activeGoal = goalOf(WEIGHT, "at_most", 82, startedAt, {
  deadline: daysAhead(90),
  progress: {
    available: true,
    current: pointOf(WEIGHT, 83.5, daysAgo(2)),
    remaining: { value: 1.5, unit: "kg" },
    met: false,
    firstMetAt: null,
  },
});
const history = goalEventsOf(
  { kind: "deadline_changed", at: daysAgo(10), from: null, to: daysAhead(90) },
  {
    kind: "target_changed",
    at: daysAgo(20),
    from: { value: 80, unit: "kg" },
    to: { value: 82, unit: "kg" },
  },
  { kind: "created", at: startedAt, target: { value: 80, unit: "kg" }, deadline: null },
);

const meta = preview.meta({ title: "Goals/Detail", component: RoutedPage });

// Tiles, the 3M chart against the goal line with its Started marker, and how the goal evolved.
export const Active = meta.story({
  args: { path: `/goals/${activeGoal.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, activeGoal, points, history));
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      await canvas.findByRole("heading", { level: 2, name: "At or below 82.0 kg" }),
    ).toBeVisible();
    await expect(canvas.getByText("Weight goal · Active")).toBeVisible();
    // Under the module's header, with the tab it is listed in marked and a way back to that list.
    await expect(canvas.getByRole("heading", { level: 1, name: "Goals" })).toBeVisible();
    const tabs = canvas.getByRole("navigation", { name: "Goals" });
    const active = within(tabs).getByRole("link", { name: "Active" });
    await waitFor(() => expect(active).toHaveAccessibleDescription("1"));
    await expect(active).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("link", { name: "Goals" })).toHaveAttribute("href", "/goals");
    // Edit is the page's own action; New goal stays secondary beside the module's name.
    await expect(canvas.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `/goals/${activeGoal.id}/edit`,
    );
    await expect(canvas.getByRole("link", { name: "New goal" })).toHaveAttribute(
      "href",
      "/goals/new",
    );
    // Closing can't be undone, so it sits behind the goal's menu, not beside Edit.
    await expect(canvas.queryByRole("button", { name: "Close goal" })).toBeNull();
    const menu = canvas.getByRole("button", { name: "Actions for Weight goal" });
    await userEvent.click(menu);
    await userEvent.click(await canvas.findByRole("menuitem", { name: "Close goal" }));
    const dialog = await within(document.body).findByRole("alertdialog", {
      name: "Close this goal?",
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(menu).toHaveFocus());

    const tiles = canvas.getByRole("list", { name: "Progress" });
    const tile = (name: string) => within(tiles).getByRole("listitem", { name });
    await expect(tile("Current")).toHaveTextContent(`Current83.5 kg${dateOf(daysAgo(2))}`);
    await expect(tile("To go")).toHaveTextContent("To go1.5 kg");
    await expect(tile("Deadline")).toHaveTextContent(`Deadline${dateOf(daysAhead(90))}`);
    await expect(tile("Started")).toHaveTextContent(`Started${dateOf(startedAt)}`);

    const chart = canvas.getByRole("region", { name: "Over time" });
    await expect(within(chart).getByRole("button", { name: "3M", pressed: true })).toBeVisible();
    // Laid out as a measurement's chart: a caption under the title, the facts below.
    await expect(await within(chart).findByText(/^3 readings: /)).toBeVisible();
    await expect(
      within(chart).getByText("Selected period: Dec 1, 2025 – Mar 1, 2026"),
    ).toBeVisible();
    await expect(within(chart).getByRole("heading", { name: "In this period" })).toBeVisible();
    await expect(
      within(chart)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["First", "Lowest", "Highest"]);
    await waitFor(() => expect(canvasElement.querySelector(".wk-chart-goal line")).not.toBeNull());
    await expect(canvasElement.querySelector(".wk-chart-marker line")).not.toBeNull();

    const timeline = canvas.getByRole("region", { name: "History" });
    await expect(
      within(timeline)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      `Deadline: None → ${dateOf(daysAhead(90))}${dateOf(daysAgo(10))}`,
      `Target: 80.0 kg → 82.0 kg${dateOf(daysAgo(20))}`,
      `Created${dateOf(startedAt)}`,
    ]);
    // Facts only: no percentage complete.
    await expect(canvas.queryByText(/%/)).toBeNull();
  },
});

// Changing range refetches the goal's values; All reaches back before the goal started.
export const ChangeRange = meta.story({
  args: { path: `/goals/${activeGoal.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, activeGoal, points, history));
  },
  play: async ({ canvas }) => {
    await canvas.findByText(/^3 readings: /);
    await userEvent.click(canvas.getByRole("button", { name: "All" }));
    await expect(await canvas.findByText(/^4 readings: /)).toBeVisible();
  },
});

// Nothing in the range: the period stays, with no readings line, no axes and no facts; the
// current value is the first tile, so the empty chart doesn't repeat it.
export const ChartNoneInRange = meta.story({
  args: { path: `/goals/${activeGoal.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, activeGoal, [pointOf(WEIGHT, 85.1, daysAgo(200))], history));
  },
  play: async ({ canvas, canvasElement }) => {
    const chart = await canvas.findByRole("region", { name: "Over time" });
    await expect(await within(chart).findByText("No readings in this period.")).toBeVisible();
    await expect(
      within(chart).getByText("Selected period: Dec 1, 2025 – Mar 1, 2026"),
    ).toBeVisible();
    await expect(within(chart).queryByText(/readings?: /)).toBeNull();
    await expect(within(chart).queryByText(/85\.1|83\.5/)).toBeNull();
    await expect(within(chart).queryByRole("heading", { name: "In this period" })).toBeNull();
    await expect(canvasElement.querySelector("svg.recharts-surface")).toBeNull();
  },
});

// The values still loading: the period is known, so it's stated; nothing else waits in its place.
export const ChartLoading = meta.story({
  args: { path: `/goals/${activeGoal.id}` },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/modules/goals/goalValues`, () => new Promise<Response>(() => {})),
      ...api(metric, activeGoal, points, history),
    );
  },
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("region", { name: "Over time" });
    await expect(
      within(chart).getByText("Selected period: Dec 1, 2025 – Mar 1, 2026"),
    ).toBeVisible();
    await expect(within(chart).queryByText(/readings?: /)).toBeNull();
    await expect(within(chart).queryByRole("alert")).toBeNull();
  },
});

// The values fail to load: the error and Try again, under the period, which doesn't need them.
export const ChartFailed = meta.story({
  args: { path: `/goals/${activeGoal.id}` },
  beforeEach: ({ msw }) => {
    let attempts = 0;
    msw.use(
      http.post(`${API}/modules/goals/goalValues`, () => {
        attempts += 1;
        if (attempts === 1) return failure("internal", 500);
        return undefined;
      }),
      ...api(metric, activeGoal, points, history),
    );
  },
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("region", { name: "Over time" });
    const alert = await within(chart).findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load the chart.");
    await expect(
      within(chart).getByText("Selected period: Dec 1, 2025 – Mar 1, 2026"),
    ).toBeVisible();
    await expect(within(chart).queryByText(/readings?: /)).toBeNull();
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await expect(await within(chart).findByText(/^3 readings: /)).toBeVisible();
  },
});

// Met is a fact with the date first met; a passed deadline is a fact too, never a failure.
export const MetAndPassed = meta.story({
  args: { path: "/goals/met" },
  beforeEach: ({ msw }) => {
    const goal = goalOf(WEIGHT, "at_most", 84, daysAgo(100), {
      deadline: daysAhead(-5),
      deadlinePassed: true,
      progress: {
        available: true,
        current: pointOf(WEIGHT, 83.5, daysAgo(2)),
        remaining: null,
        met: true,
        firstMetAt: daysAgo(30),
      },
    });
    msw.use(...api(metric, goal, points, goalEventsOf()));
  },
  play: async ({ canvas }) => {
    const tiles = await canvas.findByRole("list", { name: "Progress" });
    await expect(within(tiles).getByRole("listitem", { name: "Status" })).toHaveTextContent(
      `StatusTarget metFirst met ${dateOf(daysAgo(30))}`,
    );
    await expect(within(tiles).getByRole("listitem", { name: "Deadline" })).toHaveTextContent(
      `Deadline${dateOf(daysAhead(-5))}Passed`,
    );
  },
});

// Met before but not now: still To go, with when it was first met, so it isn't read as met now
// or as never met.
export const MetBeforeNotNow = meta.story({
  args: { path: "/goals/met-before" },
  beforeEach: ({ msw }) => {
    const goal = goalOf(WEIGHT, "at_most", 82, daysAgo(100), {
      progress: {
        available: true,
        current: pointOf(WEIGHT, 83.5, daysAgo(2)),
        remaining: { value: 1.5, unit: "kg" },
        met: false,
        firstMetAt: daysAgo(30),
      },
    });
    msw.use(...api(metric, goal, points, goalEventsOf()));
  },
  play: async ({ canvas }) => {
    const tiles = await canvas.findByRole("list", { name: "Progress" });
    await expect(within(tiles).getByRole("listitem", { name: "To go" })).toHaveTextContent(
      `To go1.5 kgMet before, first on ${dateOf(daysAgo(30))}`,
    );
    await expect(within(tiles).queryByRole("listitem", { name: "Status" })).toBeNull();
  },
});

// A closed goal shows its period and its closing in the history.
export const Closed = meta.story({
  args: { path: "/goals/closed" },
  beforeEach: ({ msw }) => {
    const goal = goalOf(WEIGHT, "at_most", 82, daysAgo(80), {
      state: "closed",
      closedAt: daysAgo(5),
      closingNote: "Close enough",
    });
    msw.use(
      ...api(
        metric,
        goal,
        points,
        goalEventsOf(
          { kind: "closed", at: daysAgo(5), note: "Close enough" },
          { kind: "created", at: daysAgo(80), target: { value: 82, unit: "kg" }, deadline: null },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Weight goal · Closed")).toBeVisible();
    await expect(canvas.getByText(/^Closing note:/)).toHaveTextContent(
      "Closing note: Close enough",
    );
    // Listed under Past, and the way back returns there.
    const past = canvas.getByRole("link", { name: "Past" });
    await waitFor(() => expect(past).toHaveAccessibleDescription("1"));
    await waitFor(() => expect(past).toHaveAttribute("aria-current", "page"));
    await expect(canvas.getByRole("link", { name: "Goals" })).toHaveAttribute(
      "href",
      "/goals?tab=past",
    );
    // Closed goals are read-only.
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /^Actions for/ })).toBeNull();
    const tiles = canvas.getByRole("list", { name: "Progress" });
    await expect(within(tiles).getByRole("listitem", { name: "Period" })).toHaveTextContent(
      `Period${dateOf(daysAgo(80))}to ${dateOf(daysAgo(5))}`,
    );
    await expect(within(tiles).getByRole("listitem", { name: "Deadline" })).toHaveTextContent(
      "DeadlineNone",
    );
    const timeline = canvas.getByRole("region", { name: "History" });
    await expect(within(timeline).getAllByRole("listitem")[0]).toHaveTextContent(
      `ClosedClose enough${dateOf(daysAgo(5))}`,
    );
  },
});

// Targets, values and history in the user's units.
export const ImperialUnits = meta.story({
  args: { path: `/goals/${activeGoal.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial, activeGoal, points, history));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 2, name: "At or below 180.8 lb" }),
    ).toBeVisible();
    const timeline = canvas.getByRole("region", { name: "History" });
    await expect(within(timeline).getAllByRole("listitem")[1]).toHaveTextContent(
      /^Target: 176\.4 lb → 180\.8 lb/,
    );
  },
});

// No readings yet: no chart, only the facts that exist.
export const NoReadings = meta.story({
  args: { path: "/goals/none" },
  beforeEach: ({ msw }) => {
    const goal = goalOf(WEIGHT, "at_most", 82, daysAgo(3));
    msw.use(...api(metric, goal, [], goalEventsOf()));
  },
  play: async ({ canvas, canvasElement }) => {
    const tiles = await canvas.findByRole("list", { name: "Progress" });
    await expect(within(tiles).getByRole("listitem", { name: "Current" })).toHaveTextContent(
      "CurrentNo readings yet",
    );
    await expect(within(tiles).getByRole("listitem", { name: "To go" })).toHaveTextContent(
      "To go—",
    );
    await expect(canvas.queryByRole("region", { name: "Over time" })).toBeNull();
    await expect(canvasElement.querySelector("svg.recharts-surface")).toBeNull();
  },
});

// While the metric's module is unavailable the goal is kept read-only: no chart and no tiles.
export const MetricUnavailable = meta.story({
  args: { path: "/goals/dark" },
  beforeEach: ({ msw }) => {
    const goal = goalOf(BODY_FAT, "at_most", 20, daysAgo(30), { progress: { available: false } });
    msw.use(
      http.post(`${API}/modules/goals/goalValues`, () => failure("unavailable", 503)),
      ...api(
        metric,
        goal,
        [],
        goalEventsOf({
          kind: "created",
          at: daysAgo(30),
          target: { value: 20, unit: "percent" },
          deadline: null,
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 2, name: "Unavailable" }),
    ).toBeVisible();
    await expect(canvas.getByText(`${BODY_FAT} goal · Active`)).toBeVisible();
    await expect(canvas.getByText("Unavailable. This goal is kept read-only.")).toBeVisible();
    await expect(canvas.queryByRole("list", { name: "Progress" })).toBeNull();
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Close goal" })).toBeNull();
    await expect(canvas.queryByRole("region", { name: "Over time" })).toBeNull();
    const timeline = canvas.getByRole("region", { name: "History" });
    await expect(within(timeline).getAllByRole("listitem")).toHaveLength(1);
  },
});

export const LoadFailed = meta.story({
  args: { path: "/goals/failed" },
  beforeEach: ({ msw }) => {
    // Handlers given first take precedence.
    msw.use(
      http.post(`${API}/modules/goals/getGoal`, () => failure("not_found", 404)),
      ...api(metric, activeGoal, points, history),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Couldn't load this page");
  },
});
