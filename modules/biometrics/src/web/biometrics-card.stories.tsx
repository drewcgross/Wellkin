import {
  QueryClient,
  QueryClientProvider,
  useQueryErrorResetBoundary,
} from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock } from "@wellkin/core";
import { ClockProvider, DashboardCardFrame, TextProvider } from "@wellkin/core/web";
import { delay, HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import {
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
  trackingGroupOf,
} from "../../seed.ts";
import { BiometricsCard } from "./biometrics-card.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const LIST_MEASUREMENTS = `${API}/modules/biometrics/listMeasurements`;
const PREFS_GET = `${API}/core/prefs/get`;
const TRACKING_GROUPS = `${API}/modules/biometrics/listTrackingGroups`;
const OVERVIEW_SOURCE = `${API}/modules/biometrics/getOverviewSource`;

const listBody = z.object({ measurement: z.string() });
const metricBody = z.object({ metricId: z.string(), from: z.string().optional() });

const metric = {
  unitSystem: "metric",
  timeZone: "UTC",
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

// The card's window ends at the injected now, so the fixtures are dated relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const clock = fixedClock(NOW);
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();

type Reading = ReturnType<typeof readingOf>;

// Weight trending down over the 90 days; one waist reading, long ago; no body fat.
const readings: Reading[] = [
  readingOf("weight", 84.2, daysAgo(80)),
  readingOf("weight", 83.4, daysAgo(50)),
  readingOf("weight", 82.9, daysAgo(20)),
  readingOf("weight", 81.6, daysAgo(2)),
  readingOf("waist", 90, daysAgo(200)),
];

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

type Group = ReturnType<typeof trackingGroupOf>;

/** The source Overview shows: Recently recorded, or `group`. */
const sourceApi = (group: Group | null = null): HttpHandler[] => [
  http.post(TRACKING_GROUPS, () => ok({ items: group ? [group] : [] })),
  http.post(OVERVIEW_SOURCE, () => ok({ trackingGroup: group?.id ?? null })),
];

/** The read API over the user's `stored` readings, with Overview's source `group`. */
function api(
  prefs: typeof metric | typeof imperial,
  stored: Reading[],
  group: Group | null = null,
): HttpHandler[] {
  const recorded = stored.map(({ measurement }) => measurement);
  return [
    http.post(LIST_MEASUREMENTS, () => ok(measurementList({}, recorded))),
    http.post(PREFS_GET, () => ok(prefs)),
    ...sourceApi(group),
    http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
      const { measurement } = listBody.parse(await request.json());
      const newest = stored
        .filter((reading) => reading.measurement === measurement)
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
      return ok(readingPage(...newest.slice(0, 1)));
    }),
    http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
      const { metricId, from } = metricBody.parse(await request.json());
      const inWindow = stored.filter(
        (reading) =>
          `modules.biometrics.${reading.measurement}` === metricId &&
          (from === undefined || reading.takenAt >= from),
      );
      return ok(metricPointsOf(...inWindow));
    }),
  ];
}

/** The card as Home frames it, on a router so its rows can link. */
function FramedCard() {
  const { reset } = useQueryErrorResetBoundary();
  return (
    <DashboardCardFrame title="Biometrics" onReset={reset}>
      <BiometricsCard userId="019ca8bb-b5c0-7000-8000-000000000001" />
    </DashboardCardFrame>
  );
}

function MeasurementPage() {
  return <p>Measurement page</p>;
}

function Home() {
  const router = createMemoryRouter(
    [
      { path: "/", Component: FramedCard },
      { path: "/biometrics/measurements/:measurement", Component: MeasurementPage },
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

const meta = preview.meta({ title: "Biometrics/Dashboard card", component: Home });

const rowsIn = async (canvas: { findAllByRole: (role: "link") => Promise<HTMLElement[]> }) =>
  canvas.findAllByRole("link");

// Overview's source, Recently recorded: a row per measurement recorded, newest first, its latest
// value leading over its date, and the 90-day sparkline with a dot on its latest point, as on Overview.
export const Default = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, readings)),
  play: async ({ canvas, canvasElement }) => {
    const [weight, waist, ...rest] = await rowsIn(canvas);
    await expect(rest).toHaveLength(0);
    await expect(weight).toHaveTextContent(
      // This year's date drops the year; last year's keeps it.
      "Weight81.6 kgFeb 27",
    );
    // The value is the row's most prominent text, larger than the measurement's name.
    const value = within(weight ?? canvasElement).getByText("81.6 kg");
    const name = within(weight ?? canvasElement).getByText("Weight");
    await expect(Number.parseFloat(getComputedStyle(value).fontSize)).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(name).fontSize),
    );
    await expect(weight).toHaveAttribute("href", "/biometrics/measurements/weight");
    await expect(
      weight?.querySelector("svg polyline")?.getAttribute("points")?.split(" "),
    ).toHaveLength(4);
    await expect(weight?.querySelector("svg [data-latest]")).not.toBeNull();
    // Recorded, but not in the last 90 days: the latest value and its date, with no trend.
    await expect(waist).toHaveTextContent(/^Waist90\.0 cmAug 13, 2025$/);
    // The only chart is weight's; it is hidden from assistive technology.
    const charts = canvasElement.querySelectorAll("svg:has(polyline)");
    await expect(charts).toHaveLength(1);
    await expect(charts[0]).toHaveAttribute("aria-hidden", "true");
  },
});

// A row opens the measurement's page.
export const RowOpensMeasurement = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, readings)),
  play: async ({ canvas }) => {
    const [weight] = await rowsIn(canvas);
    if (!weight) throw new Error("no rows");
    await userEvent.click(weight);
    await expect(await canvas.findByText("Measurement page")).toBeVisible();
  },
});

// Two readings in the window draw no shape, so no trend shows, as on Overview: the value and its
// date alone.
export const FewReadings = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      ...api(metric, [
        readingOf("weight", 83.4, daysAgo(50)),
        readingOf("weight", 82.9, daysAgo(2)),
      ]),
    ),
  play: async ({ canvas, canvasElement }) => {
    const [weight] = await rowsIn(canvas);
    await expect(weight).toHaveTextContent(/^Weight82\.9 kgFeb 27$/);
    await expect(canvasElement.querySelectorAll("svg:has(polyline)")).toHaveLength(0);
  },
});

// In the user's units.
export const Imperial = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(imperial, readings)),
  play: async ({ canvas }) => {
    const [weight, waist] = await rowsIn(canvas);
    await expect(weight).toHaveTextContent("179.9 lb");
    await expect(waist).toHaveTextContent("35.5 in");
  },
});

// First run, Recently recorded: nothing to show yet, said in words; View all beside the heading
// leads on.
export const NeverLogged = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, [])),
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText("No readings yet")).toBeVisible();
    await expect(canvasElement.querySelectorAll("a")).toHaveLength(0);
  },
});

const shape = trackingGroupOf("Shape", ["body-fat", "waist", "weight", "hips"]);

// Overview shows a tracking group: its first three in the group's order, one never recorded saying
// so; the fourth is left to View all.
export const TrackingGroup = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, readings, shape)),
  play: async ({ canvas }) => {
    const rows = await rowsIn(canvas);
    await expect(rows.map((row) => row.textContent)).toEqual([
      "Body fatNot recorded yet",
      "Waist90.0 cmAug 13, 2025",
      expect.stringMatching(/^Weight81\.6 kgFeb 27/),
    ]);
  },
});

// A group holding none of the user's measurements says so.
export const EmptyGroup = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, readings, trackingGroupOf("Empty", []))),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("This group has no measurements yet.")).toBeVisible();
  },
});

// Biometrics is dark: the server answers its capabilities unavailable.
export const Unavailable = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(LIST_MEASUREMENTS, () => failure("unavailable", 503)),
      http.post(PREFS_GET, () => ok(metric)),
      ...sourceApi(),
    ),
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("region", { name: "Biometrics" });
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
      http.post(LIST_MEASUREMENTS, () =>
        ++calls === 1 ? failure("internal", 500) : ok(measurementList({}, ["weight", "waist"])),
      ),
      ...api(metric, readings).slice(1),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Couldn't load this. Your data is safe.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(await rowsIn(canvas)).toHaveLength(2);
  },
});

// Slow: the card shows its spinner until the rows arrive.
export const Loading = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(LIST_MEASUREMENTS, async () => {
        await delay(1_000);
        return ok(measurementList({}, ["weight", "waist"]));
      }),
      ...api(metric, readings).slice(1),
    ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(await canvas.findAllByRole("link", {}, { timeout: 3_000 })).toHaveLength(2);
  },
});

/** The lines a piece of text wraps onto. */
function linesOf(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
}

// On a narrow screen nothing is squeezed: each name and its value keep to one line, and the
// sparkline moves under them where there is no room beside.
export const Narrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => msw.use(...api(metric, readings)),
  play: async ({ canvas }) => {
    const rows = await rowsIn(canvas);
    await expect(rows).toHaveLength(2);
    for (const row of rows) {
      const name = within(row).getByText(/^(Weight|Body fat|Waist)$/);
      await expect(linesOf(name)).toBe(1);
      // The value, and its date beside it, each on one line.
      for (const part of name.nextElementSibling?.children ?? []) {
        await expect(linesOf(part)).toBe(1);
      }
    }
    // Weight's value and its sparkline: the sparkline sits below, not beside.
    const [weight] = rows;
    const value = within(weight ?? canvas.getByRole("list")).getByText(/^81\.6 kg/);
    const sparkline = weight?.querySelector("svg:has(polyline)");
    await expect(sparkline?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      value.getBoundingClientRect().bottom,
    );
  },
});
