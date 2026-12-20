import {
  QueryClient,
  QueryClientProvider,
  useQueryErrorResetBoundary,
} from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock } from "@wellkin/core";
import { ClockProvider, DashboardCardFrame, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { goalsMessages } from "../../messages.ts";
import { goalOf, goalPage, pointOf } from "../../seed.ts";
import { GoalsCard } from "./goals-card.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

// Dates in this year drop the year (COPY_VOICE.md); the clock is in Kathmandu's Mar 1, 2026.
const clock = fixedClock(new Date("2026-03-01T09:30:00Z"));

const API = "/api/capabilities";
const LIST_GOALS = `${API}/modules/goals/listGoals`;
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

// Body fat is missing: its module offers no metric for it right now.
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

type Goal = ReturnType<typeof goalOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

/** A fake of the API the card reads, holding the user's active `goals`. */
function api(prefs: typeof metric | typeof imperial, goals: Goal[]): HttpHandler[] {
  return [
    http.post(`${API}/core/prefs/get`, () => ok(prefs)),
    http.post(`${API}/core/metrics/list`, () => ok(METRICS)),
    http.post(LIST_GOALS, () => ok(goalPage(...goals))),
  ];
}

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

/** The card as Home frames it, on a router so its rows can link. */
function FramedCard() {
  const { reset } = useQueryErrorResetBoundary();
  return (
    <DashboardCardFrame title="Goals" onReset={reset}>
      <GoalsCard userId="019ca8bb-b5c0-7000-8000-000000000001" />
    </DashboardCardFrame>
  );
}

function GoalPage() {
  return <p>Goal page</p>;
}

function Home() {
  const router = createMemoryRouter(
    [
      { path: "/", Component: FramedCard },
      { path: "/goals/:id", Component: GoalPage },
    ],
    { initialEntries: ["/"] },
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

const meta = preview.meta({ title: "Goals/Dashboard card", component: Home });

// A row per active goal: target, current value, what remains or "Target met", and the deadline.
export const Default = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, [weightGoal, waistGoal])),
  play: async ({ canvas }) => {
    const [weight, waist] = await canvas.findAllByRole("link");
    // The current value's date is in the user's timezone (Kathmandu is already Mar 1).
    await expect(weight).toHaveTextContent(
      "WeightAt or below 82.0 kg · By Mar 31, 2027Current 83.5 kg, Mar 11.5 kg to go",
    );
    await expect(weight).toHaveAttribute("href", `/goals/${weightGoal.id}`);
    await expect(waist).toHaveTextContent(
      "WaistAt or below 90.0 cm · Deadline passed, Feb 1Current 89.5 cm, Feb 20Target met",
    );
    // Status is icon plus text, never colour alone; the icon is decorative beside its text.
    if (!waist) throw new Error("no waist row");
    await expect(
      within(waist).getByText("Target met").querySelector("svg[aria-hidden]"),
    ).not.toBeNull();
    // Facts only: no percentage complete.
    await expect(canvas.queryByText(/%/)).toBeNull();
  },
});

// A row opens the goal.
export const RowOpensGoal = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, [weightGoal])),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: /Weight/ }));
    await expect(await canvas.findByText("Goal page")).toBeVisible();
  },
});

// In the user's units.
export const Imperial = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(imperial, [weightGoal])),
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("link", { name: /Weight/ });
    await expect(weight).toHaveTextContent("At or below 180.8 lb");
    await expect(weight).toHaveTextContent("Current 184.1 lb, Mar 1");
    await expect(weight).toHaveTextContent("3.3 lb to go");
  },
});

export const Empty = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, [])),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("No active goals. Set one on any measurement to follow it here."),
    ).toBeVisible();
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
  },
});

// A goal whose metric's module is unavailable gets an unavailable row; the rest still show.
export const GoalUnavailable = meta.story({
  name: "Unavailable goal",
  beforeEach: ({ msw }) => msw.use(...api(metric, [weightGoal, bodyFatGoal])),
  play: async ({ canvas }) => {
    const [weight, bodyFat] = await canvas.findAllByRole("link");
    await expect(weight).toHaveTextContent("1.5 kg to go");
    await expect(bodyFat).toHaveTextContent(
      `${BODY_FAT}At or below 20.0% · No deadlineUnavailable. This goal is kept read-only.`,
    );
    await expect(bodyFat).toHaveAttribute("href", `/goals/${bodyFatGoal.id}`);
  },
});

// Goals is dark: the server answers its capabilities unavailable.
export const Unavailable = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(LIST_GOALS, () => failure("unavailable", 503)),
      ...api(metric, []),
    ),
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("region", { name: "Goals" });
    await expect(
      await canvas.findByText("Unavailable right now. Your data is safe."),
    ).toBeVisible();
    await expect(card.querySelectorAll("a")).toHaveLength(0);
  },
});

// A read fails; Try again fetches afresh and the rows replace the error.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  beforeEach: ({ msw }) => {
    let calls = 0;
    msw.use(
      http.post(LIST_GOALS, () =>
        ++calls === 1 ? failure("internal", 500) : ok(goalPage(weightGoal)),
      ),
      ...api(metric, []),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Couldn't load this. Your data is safe.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(await canvas.findAllByRole("link")).toHaveLength(1);
  },
});
