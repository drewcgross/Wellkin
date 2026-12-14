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
import { expect, userEvent } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { measureList, metricPointsOf, readingOf, readingPage } from "../../seed.ts";
import { BiometricsCard } from "./biometrics-card.tsx";

const API = "/api/capabilities";
const LIST_MEASURES = `${API}/modules/biometrics/listMeasures`;
const PREFS_GET = `${API}/core/prefs/get`;

const listBody = z.object({ measure: z.string() });
const metricBody = z.object({ metricId: z.string(), from: z.string().optional() });

const metric = { unitSystem: "metric", timeZone: "UTC", version: 1 } as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

// The card's window ends at the injected now, so the fixtures are dated relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const clock = fixedClock(NOW);
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const dateOf = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", dateStyle: "medium" }).format(new Date(iso));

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

function api(prefs: typeof metric | typeof imperial, stored: Reading[]): HttpHandler[] {
  return [
    http.post(LIST_MEASURES, () => ok(measureList())),
    http.post(PREFS_GET, () => ok(prefs)),
    http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
      const { measure } = listBody.parse(await request.json());
      const newest = stored
        .filter((reading) => reading.measure === measure)
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
      return ok(readingPage(...newest.slice(0, 1)));
    }),
    http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
      const { metricId, from } = metricBody.parse(await request.json());
      const inWindow = stored.filter(
        (reading) =>
          `modules.biometrics.${reading.measure}` === metricId &&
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

function MeasurePage() {
  return <p>Measure page</p>;
}

function Home() {
  const router = createMemoryRouter(
    [
      { path: "/", Component: FramedCard },
      { path: "/biometrics/measures/:measure", Component: MeasurePage },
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

// One row per measure: its latest value and date, and the 90-day sparkline.
export const Default = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, readings)),
  play: async ({ canvas, canvasElement }) => {
    const [weight, bodyFat, waist] = await rowsIn(canvas);
    await expect(weight).toHaveTextContent(`Weight81.6 kg · ${dateOf(daysAgo(2))}`);
    await expect(weight).toHaveAttribute("href", "/biometrics/measures/weight");
    await expect(
      weight?.querySelector("svg polyline")?.getAttribute("points")?.split(" "),
    ).toHaveLength(4);
    // Never logged: no value, and the sparkline says so.
    await expect(bodyFat).toHaveTextContent("Body fatNot recorded yet");
    // Logged, but not in the last 90 days: the latest value still shows, with no sparkline and
    // never "Not recorded yet", which is only for a measure never recorded.
    await expect(waist).toHaveTextContent(
      `Waist90.0 cm · ${dateOf(daysAgo(200))}No readings in the last 90 days`,
    );
    // The only chart is weight's; it is hidden from assistive technology.
    await expect(canvasElement.querySelectorAll("svg[aria-hidden='true']")).toHaveLength(1);
  },
});

// A row opens the measure's page.
export const RowOpensMeasure = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, readings)),
  play: async ({ canvas }) => {
    const [weight] = await rowsIn(canvas);
    if (!weight) throw new Error("no rows");
    await userEvent.click(weight);
    await expect(await canvas.findByText("Measure page")).toBeVisible();
  },
});

// In the user's units.
export const Imperial = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(imperial, readings)),
  play: async ({ canvas }) => {
    const [weight, , waist] = await rowsIn(canvas);
    await expect(weight).toHaveTextContent("179.9 lb");
    await expect(waist).toHaveTextContent("35.5 in");
  },
});

// First run: every measure is listed, none logged yet.
export const NeverLogged = meta.story({
  beforeEach: ({ msw }) => msw.use(...api(metric, [])),
  play: async ({ canvas }) => {
    const rows = await rowsIn(canvas);
    await expect(rows.map((row) => row.textContent)).toEqual([
      "WeightNot recorded yet",
      "Body fatNot recorded yet",
      "WaistNot recorded yet",
    ]);
  },
});

// Biometrics is dark: the server answers its capabilities unavailable.
export const Unavailable = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(LIST_MEASURES, () => failure("unavailable", 503)),
      http.post(PREFS_GET, () => ok(metric)),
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
      http.post(LIST_MEASURES, () =>
        ++calls === 1 ? failure("internal", 500) : ok(measureList()),
      ),
      ...api(metric, readings).slice(1),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Couldn't load this. Your data is safe.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(await rowsIn(canvas)).toHaveLength(3);
  },
});

// Slow: the card shows its spinner until the rows arrive.
export const Loading = meta.story({
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(LIST_MEASURES, async () => {
        await delay(1_000);
        return ok(measureList());
      }),
      ...api(metric, readings).slice(1),
    ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(await canvas.findAllByRole("link", {}, { timeout: 3_000 })).toHaveLength(3);
  },
});
