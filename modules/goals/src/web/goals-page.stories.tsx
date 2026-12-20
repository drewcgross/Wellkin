import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { goalsMessages } from "../../messages.ts";
import {
  edgeGoals,
  goalOf,
  goalPage,
  pointOf,
  type SeedMetric,
  seedGoalOutputs,
} from "../../seed.ts";
import { GoalsLayout } from "./goals-layout.tsx";
import { GoalsPage } from "./goals-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const WEIGHT = "modules.biometrics.weight";
const WAIST = "modules.biometrics.waist";
const BODY_FAT = "modules.biometrics.body-fat";

const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;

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
    {
      id: WAIST,
      name: "Waist",
      dimension: "length",
      canonicalUnit: "cm",
      precision: { cm: 0.1, in: 0.25 },
      limits: { min: { value: 40, unit: "cm" }, max: { value: 250, unit: "cm" } },
      kind: "level",
      values: "modules.biometrics.metricValues",
    },
  ],
};

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...goalsMessages } });

// Where the page navigates to, so a story can see it arrive.
function Destination() {
  return <h2>New goal</h2>;
}

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/goals",
        Component: GoalsLayout,
        children: [
          { path: "/goals", Component: GoalsPage },
          { path: "/goals/new", Component: Destination },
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
        <TextProvider render={renderText}>
          <ClockProvider clock={storyClock}>
            <RouterProvider router={router} />
          </ClockProvider>
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Goal = ReturnType<typeof goalOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });
const listBody = z.object({ state: z.enum(["active", "closed"]) });

/** A fake of the Goals API holding `goals`; each goal's sparkline is `values[goal id]`. */
function api(
  prefs: { unitSystem: string; timeZone: string; version: number },
  goals: Goal[],
  values: Record<string, ReturnType<typeof pointOf>[]> = {},
): HttpHandler[] {
  return [
    http.post(`${API}/core/prefs/get`, () => ok(prefs)),
    http.post(`${API}/core/metrics/list`, () => ok(METRICS)),
    http.post(`${API}/modules/goals/listGoals`, async ({ request }) => {
      const { state } = listBody.parse(await request.json());
      return ok(goalPage(...goals.filter((goal) => goal.state === state)));
    }),
    http.post(`${API}/modules/goals/goalValues`, async ({ request }) => {
      const { id, from } = z
        .object({ id: z.string(), from: z.string().optional() })
        .parse(await request.json());
      return ok((values[id] ?? []).filter(({ takenAt }) => from === undefined || takenAt >= from));
    }),
  ];
}

const meta = preview.meta({ title: "Goals/Page", component: RoutedPage });

const weightGoal = goalOf(WEIGHT, "at_most", 82, "2026-01-05T08:00:00.000Z", {
  deadline: "2027-03-31",
  progress: {
    available: true,
    current: pointOf(WEIGHT, 83.5, "2026-02-28T20:00:00.000Z"),
    remaining: { value: 1.5, unit: "kg" },
    met: false,
    firstMetAt: null,
  },
});
const waistGoal = goalOf(WAIST, "at_most", 90, "2026-01-02T08:00:00.000Z", {
  deadline: "2026-02-01",
  deadlinePassed: true,
  progress: {
    available: true,
    current: pointOf(WAIST, 89.5, "2026-02-20T08:00:00.000Z"),
    remaining: null,
    met: true,
    firstMetAt: "2026-02-10T08:00:00.000Z",
  },
});
const bodyFatGoal = goalOf(BODY_FAT, "at_most", 20, "2026-01-01T08:00:00.000Z", {
  progress: { available: false },
});
const closedGoal = goalOf(WEIGHT, "at_least", 60, "2025-06-01T08:00:00.000Z", {
  state: "closed",
  closedAt: "2025-12-01T08:00:00.000Z",
});
const metClosedGoal = goalOf(WAIST, "at_most", 88, "2025-03-01T08:00:00.000Z", {
  state: "closed",
  closingNote: "Happy here.",
  closedAt: "2025-09-15T08:00:00.000Z",
  progress: {
    available: true,
    current: pointOf(WAIST, 89, "2025-09-10T08:00:00.000Z"),
    remaining: { value: 1, unit: "cm" },
    met: false,
    firstMetAt: "2025-07-04T08:00:00.000Z",
  },
});
const unavailableClosedGoal = goalOf(BODY_FAT, "at_most", 18, "2025-01-01T08:00:00.000Z", {
  state: "closed",
  closedAt: "2025-02-01T08:00:00.000Z",
  progress: { available: false },
});

// Each active goal states its target, deadline fact, current value and what remains, as facts.
export const ActiveGoals = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(metric, [weightGoal, waistGoal, closedGoal], {
        [weightGoal.id]: [
          // Before the sparkline's 3 months, which start Dec 1 in the user's zone.
          pointOf(WEIGHT, 86, "2025-11-20T08:00:00.000Z"),
          pointOf(WEIGHT, 85, "2026-01-10T08:00:00.000Z"),
          pointOf(WEIGHT, 84.2, "2026-02-01T08:00:00.000Z"),
          pointOf(WEIGHT, 83.5, "2026-02-28T20:00:00.000Z"),
        ],
      }),
    );
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Goals" });
    const tabs = canvas.getByRole("navigation", { name: "Goals" });
    const active = within(tabs).getByRole("link", { name: "Active" });
    const past = within(tabs).getByRole("link", { name: "Past" });
    await waitFor(() => expect(active).toHaveAccessibleDescription("2"));
    await waitFor(() => expect(past).toHaveAccessibleDescription("1"));
    await expect(active).toHaveAttribute("aria-current", "page");
    await expect(past).not.toHaveAttribute("aria-current");
    await expect(canvas.getByRole("link", { name: "New goal" })).toHaveAttribute(
      "href",
      "/goals/new",
    );

    const weight = await canvas.findByRole("article", { name: "Weight" });
    await expect(within(weight).getByText("At or below 82.0 kg")).toBeVisible();
    await expect(within(weight).getByText("By Mar 31, 2027")).toBeVisible();
    // The current value's date is in the user's timezone (Kathmandu is already Mar 1).
    await expect(within(weight).getByText("Current 83.5 kg, Mar 1")).toBeVisible();
    await expect(within(weight).getByText("1.5 kg to go")).toBeVisible();
    await waitFor(() => expect(within(weight).getByTestId("goal-sparkline")).toBeInTheDocument());
    // The last 3 months, as every sparkline, said once above the cards; a dot on the latest point.
    const sparkline = within(weight).getByTestId("goal-sparkline");
    await expect(
      sparkline.querySelector("polyline")?.getAttribute("points")?.split(" "),
    ).toHaveLength(3);
    await expect(sparkline.querySelector("[data-latest]")).not.toBeNull();
    // Waist has too few values in the window to show a trend, so none is drawn.
    await expect(
      within(canvas.getByRole("article", { name: "Waist" })).queryByTestId("goal-sparkline"),
    ).toBeNull();
    await expect(canvas.getByText("Trends show the last 3 months")).toBeVisible();

    const waist = canvas.getByRole("article", { name: "Waist" });
    await expect(within(waist).getByText("At or below 90.0 cm")).toBeVisible();
    await expect(within(waist).getByText("Deadline passed, Feb 1")).toBeVisible();
    await expect(within(waist).getByText("Target met, first on Feb 10")).toBeVisible();
    // Status is icon plus text, never colour alone.
    await expect(
      within(waist).getByText("Target met, first on Feb 10").querySelector("svg[aria-hidden]"),
    ).not.toBeNull();
    // Facts only: no percentage complete.
    await expect(canvas.queryByText(/%/)).toBeNull();
  },
});

/** Where `text` starts across the page, inside `card`. */
const left = (card: HTMLElement, text: string) =>
  within(card).getByText(text).getBoundingClientRect().left;

// Each card is one link to its goal, with a chevron saying so. Its sparkline and current value
// line up from card to card, whatever the name or target. A goal met before but not now says when
// it was first met, apart from what remains.
export const Cards = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    const metBefore = {
      ...weightGoal,
      progress: { ...weightGoal.progress, firstMetAt: "2026-01-20T08:00:00.000Z" },
    };
    msw.use(...api(metric, [metBefore, waistGoal], {}));
  },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("article", { name: "Weight" });
    const waist = canvas.getByRole("article", { name: "Waist" });
    const [link, ...others] = within(weight).getAllByRole("link");
    await expect(others).toEqual([]);
    await expect(link).toHaveAttribute("href", `/goals/${weightGoal.id}`);
    await expect(link).toHaveAccessibleName(/^Weight/);
    // The link is the card: its surface, not a name inside it.
    await expect(link).toHaveClass("card");
    await expect(within(weight).getByText("1.5 kg to go")).toBeVisible();
    await expect(within(weight).getByText("Met before, first on Jan 20")).toBeVisible();

    await expect(left(weight, "Current 83.5 kg, Mar 1")).toBe(
      left(waist, "Current 89.5 cm, Feb 20"),
    );
  },
});

// Targets, current values and what remains show in the user's units.
export const ImperialUnits = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial, [weightGoal]));
  },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("article", { name: "Weight" });
    await expect(within(weight).getByText("At or below 180.8 lb")).toBeVisible();
    await expect(within(weight).getByText("Current 184.1 lb, Mar 1")).toBeVisible();
    await expect(within(weight).getByText("3.3 lb to go")).toBeVisible();
  },
});

// While the metric's module is unavailable the goal is still listed, read-only.
export const MetricUnavailable = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [bodyFatGoal]));
  },
  play: async ({ canvas }) => {
    const row = await canvas.findByRole("article", { name: BODY_FAT });
    await expect(within(row).getByText("No deadline")).toBeVisible();
    await expect(within(row).getByText("Unavailable. This goal is kept read-only.")).toBeVisible();
  },
});

export const NoActiveGoals = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, []));
  },
  play: async ({ canvas }) => {
    const active = canvas.getByRole("link", { name: "Active" });
    await waitFor(() => expect(active).toHaveAccessibleDescription("0"));
    await expect(
      await canvas.findByText("No active goals. Set one on any measurement to follow it here."),
    ).toBeVisible();
  },
});

// The tab is in the URL, so Past can be linked to and survives a reload.
export const PastTab = meta.story({
  args: { path: "/goals?tab=past" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [weightGoal, closedGoal]));
  },
  play: async ({ canvas }) => {
    const past = canvas.getByRole("link", { name: "Past" });
    await waitFor(() => expect(past).toHaveAccessibleDescription("1"));
    await expect(past).toHaveAttribute("aria-current", "page");
    await expect(await canvas.findByRole("table", { name: "Past goals" })).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Active" }));
    await expect(await canvas.findByRole("article", { name: "Weight" })).toBeVisible();
  },
});

/** A table row's cell texts, its row header first. */
const cellsOf = (row: HTMLElement | undefined) =>
  [...(row?.querySelectorAll("th, td") ?? [])].map((cell) => cell.textContent);

// Past goals as a table: measurement, target, period and outcome, met or not, as facts.
export const PastGoalsTable = meta.story({
  args: { path: "/goals?tab=past" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [closedGoal, metClosedGoal, unavailableClosedGoal]));
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Past goals" });
    const headers = within(table).getAllByRole("columnheader");
    await expect(headers.map((header) => header.textContent)).toEqual([
      "Measurement",
      "Target",
      "Period",
      "Outcome",
    ]);
    const [weight, waist, bodyFat] = within(table).getAllByRole("row").slice(1);
    await expect(cellsOf(weight)).toEqual([
      "Weight",
      "At or above 60.0 kg",
      "Jun 1, 2025 – Dec 1, 2025",
      "Not met before closing",
    ]);
    await expect(cellsOf(waist).slice(0, 3)).toEqual([
      "Waist",
      "At or below 88.0 cm",
      "Mar 1, 2025 – Sep 15, 2025",
    ]);
    // The closing note, when there is one, follows the outcome.
    await expect(within(waist ?? table).getByText("First met Jul 4, 2025")).toBeVisible();
    await expect(within(waist ?? table).getByText("Happy here.")).toBeVisible();
    await expect(cellsOf(bodyFat)).toEqual([
      BODY_FAT,
      "At or below 18.0%",
      "Jan 1, 2025 – Feb 1, 2025",
      "Unavailable",
    ]);
  },
});

export const NoPastGoals = meta.story({
  args: { path: "/goals?tab=past" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [weightGoal]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Goals you close appear here.")).toBeVisible();
  },
});

export const LoadFailed = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    // Handlers given first take precedence.
    msw.use(
      http.post(`${API}/modules/goals/listGoals`, () => failure("internal", 500)),
      ...api(metric, []),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Couldn't load this page");
  },
});

// The Edge persona's goals, from the same builder the dev seed uses: a target at the lower limit
// due today, and one at the upper limit closed at the anchor with a full-length note.
export const EdgePersona = meta.story({
  args: { path: "/goals" },
  beforeEach: ({ msw }) => {
    const anchor = new Date("2026-03-01T09:30:00Z");
    const timeZone = StoryTimeZone.StJohns;
    const metrics: SeedMetric[] = [
      { id: WEIGHT, dimension: "mass", canonicalUnit: "kg", limits: { min: 20, max: 400 } },
      { id: WAIST, dimension: "length", canonicalUnit: "cm", limits: { min: 40, max: 250 } },
    ];
    const values = {
      [WEIGHT]: [
        pointOf(WEIGHT, 70, "2026-02-26T03:30:00.000Z"),
        pointOf(WEIGHT, 69.8, anchor.toISOString()),
      ],
      [WAIST]: [
        pointOf(WAIST, 250, "2026-02-20T15:30:00.000Z"),
        pointOf(WAIST, 88.25, "2026-02-28T02:29:00.000Z"),
      ],
    };
    const goals = seedGoalOutputs(edgeGoals({ anchor, timeZone, seed: 5 }), {
      now: anchor,
      timeZone,
      metrics,
      values,
    });
    msw.use(...api({ ...metric, timeZone }, goals));
  },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("article", { name: "Weight" });
    await expect(within(weight).getByText("At or below 20.0 kg")).toBeVisible();
    await expect(within(weight).getByText("By Mar 1")).toBeVisible();
    await expect(within(weight).getByText("49.8 kg to go")).toBeVisible();

    await userEvent.click(canvas.getByRole("link", { name: "Past" }));
    const table = await canvas.findByRole("table", { name: "Past goals" });
    const [waist] = within(table).getAllByRole("row").slice(1);
    await expect(cellsOf(waist).slice(0, 3)).toEqual([
      "Waist",
      "At or above 250.0 cm",
      "Feb 9 – Mar 1",
    ]);
    await expect(within(table).getByText("First met Feb 20")).toBeVisible();
    await expect(within(table).getByText(/^Hit the café-to-summit ride target/)).toBeVisible();
  },
});
