import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock, formatDateAsOf } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { delay, HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  derivedPointsOf,
  derivedValueOf,
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
} from "../../seed.ts";
import { OverviewMeasurementCards } from "./overview-measurement-cards.tsx";
import { loadedMeasurements } from "./overview-page.fixtures.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities/modules/biometrics";

const listBody = z.object({ measurement: z.string() });
const metricBody = z.object({
  metricId: z.string(),
  from: z.string().optional(),
});

// Kathmandu (UTC+5:45, no DST): dates are the user's, not UTC's.
const TIME_ZONE = StoryTimeZone.Kathmandu;
const prefs = { unitSystem: "metric", timeZone: TIME_ZONE, ...StoryFormats.Default } as const;

const renderText = createTextRenderer({
  bundled: { ...coreCatalogue, ...biometricsMessages },
});

// The sparkline's window ends at the injected now, so the fixtures are dated relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const dateOf = (iso: string) => formatDateAsOf(new Date(iso), prefs, NOW);

type Reading = ReturnType<typeof readingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = () =>
  HttpResponse.json({ ok: false, error: { code: "internal", message: "Failed" } }, { status: 500 });

/** The read API over the user's stored `readings`; `derived` overrides BMI's inputs. */
function api(readings: Reading[], derived: Reading[] = readings): HttpHandler[] {
  return [
    http.post(`${API}/listReadings`, async ({ request }) => {
      const { measurement } = listBody.parse(await request.json());
      const newest = readings
        .filter((reading) => reading.measurement === measurement)
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
      return ok(readingPage(...newest.slice(0, 1)));
    }),
    http.post(`${API}/metricValues`, async ({ request }) => {
      const { metricId, from } = metricBody.parse(await request.json());
      if (metricId === "modules.biometrics.bmi") return ok(derivedPointsOf("bmi", ...derived));
      const inWindow = readings.filter(
        (reading) =>
          `modules.biometrics.${reading.measurement}` === metricId &&
          (from === undefined || reading.takenAt >= from),
      );
      return ok(metricPointsOf(...inWindow));
    }),
    http.post(`${API}/getDerivedValue`, () => ok(derivedValueOf("bmi", ...derived))),
    // No tracking groups: Recently recorded.
    http.post(`${API}/listTrackingGroups`, () => ok({ items: [] })),
    http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: null })),
  ];
}

/** Where a link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

/** The cards over a user who has recorded the measurements in `readings`. */
function Cards({ readings }: { readings: readonly Reading[] }) {
  const measurements = measurementList(
    {},
    readings.map(({ measurement }) => measurement),
  ).items;
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics",
        element: <OverviewMeasurementCards measurements={measurements} prefs={prefs} />,
      },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/biometrics"] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={fixedClock(NOW)}>
          <TextProvider render={renderText}>
            <RouterProvider router={router} />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Biometrics/Overview measurement cards",
  component: Cards,
});

/** The element a pointer at the centre of `element` would land on, what is drawn over it included. */
const hitAt = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(left + width / 2, top + height / 2);
};

const cardOf = async (canvas: ReturnType<typeof within>, name: string) => {
  const cards = await loadedMeasurements(canvas);
  return within(cards).getByRole("link", { name: new RegExp(`^${name}`) });
};

// Weight trending down over the window: its latest value, when it was collected, and its trend.
const weights = [
  readingOf("weight", 84.2, daysAgo(80)),
  readingOf("weight", 83.4, daysAgo(50)),
  readingOf("weight", 81.6, daysAgo(2)),
];

export const QuantityWithTrend = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    msw.use(...api(weights));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Weight");
    await expect(card).toHaveTextContent("81.6 kg");
    await expect(card).toHaveTextContent(`Last recorded ${dateOf(daysAgo(2))}`);
    await waitFor(() => expect(card.querySelector("svg polyline")).not.toBeNull());
    // The change over the trend, from its first reading, in neutral words.
    await expect(card).toHaveTextContent(`−2.6 kg since ${dateOf(daysAgo(80))}`);
    await expect(card).not.toHaveTextContent(/history/);
  },
});

// Body fat, a percentage: its change is in percentage points, never a relative percent.
const bodyFats = [
  readingOf("body-fat", 24.0, daysAgo(60)),
  readingOf("body-fat", 23.1, daysAgo(30)),
  readingOf("body-fat", 22.4, daysAgo(3)),
];

export const PercentageChange = meta.story({
  args: { readings: bodyFats },
  beforeEach: ({ msw }) => {
    msw.use(...api(bodyFats));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Body fat");
    await expect(card).toHaveTextContent("22.4%");
    await waitFor(() => expect(card).toHaveTextContent(`−1.6 points since ${dateOf(daysAgo(60))}`));
  },
});

// Two waist readings show their change but no trend yet: too few for a shape. The way to its
// history stands where a trend would.
const waists = [readingOf("waist", 91, daysAgo(30)), readingOf("waist", 90, daysAgo(5))];

export const QuantityWithFewReadings = meta.story({
  args: { readings: waists },
  beforeEach: ({ msw }) => {
    msw.use(...api(waists));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Waist");
    await expect(card).toHaveTextContent("90.0 cm");
    await expect(card).toHaveTextContent(`Last recorded ${dateOf(daysAgo(5))}`);
    await expect(await within(card).findByText("View Waist history")).toHaveClass("sr-only");
    await expect(card).toHaveTextContent(`−1.0 cm since ${dateOf(daysAgo(30))}`);
    // No trend: neither a line nor a lone dot.
    await expect(card.querySelector("polyline, circle")).toBeNull();
  },
});

// A single reading has nothing to compare: neither a change nor a trend.
const oneWaist = waists.slice(-1);

export const QuantityWithOneReading = meta.story({
  args: { readings: oneWaist },
  beforeEach: ({ msw }) => {
    msw.use(...api(oneWaist));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Waist");
    await expect(card).toHaveTextContent("90.0 cm");
    await expect(await within(card).findByText("View Waist history")).toHaveClass("sr-only");
    await expect(card).not.toHaveTextContent(/since/);
    await expect(card.querySelector("polyline, circle")).toBeNull();
  },
});

// Energy, rated 0 (None) to 10 (Very high): the value over the range's top, on a bar between its ends.
const energy = [readingOf("energy", 7, daysAgo(1))];

export const Scale = meta.story({
  args: { readings: energy },
  beforeEach: ({ msw }) => {
    msw.use(...api(energy));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Energy");
    // Shown "7 / 10"; read out in words, the slash never spoken.
    await expect(within(card).getByText("7 / 10")).toBeVisible();
    await expect(card).toHaveAccessibleName(/^Energy 7 out of 10 /);
    await expect(card).toHaveTextContent("0 None");
    await expect(card).toHaveTextContent("10 Very high");
    await expect(card).toHaveTextContent(`Last recorded ${dateOf(daysAgo(1))}`);
  },
});

// Weight and height recorded: BMI shows its value and the values it was calculated from.
const height = readingOf("height", 180, daysAgo(400));
const bmiInputs = [height, ...weights];

export const DerivedAvailable = meta.story({
  args: { readings: bmiInputs },
  beforeEach: ({ msw }) => {
    msw.use(...api(bmiInputs));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "BMI");
    const item = card.closest("li");
    if (!item) throw new Error("The BMI card is not in the list");
    // Its change, as a quantity's, from its first value over the trend's period.
    const since = dateOf(daysAgo(80));
    await waitFor(() =>
      expect(item).toHaveTextContent(
        new RegExp(
          `^BMI25\\.2−0\\.8 since ${since}Calculated fromWeight 81\\.6 kg·Height 180\\.0 cm$`,
        ),
      ),
    );
    // The date is held together by non-breaking spaces.
    await expect(card).toHaveAccessibleName(
      new RegExp(`^BMI 25\\.2 −0\\.8 since ${since.replaceAll(" ", "\\s")}$`),
    );
    // Each input is its own link beside the card's, never nested in it.
    const weight = within(item).getByRole("link", { name: "Weight" });
    await expect(weight).toHaveAttribute("href", "/biometrics/measurements/weight");
    await expect(within(item).getByRole("link", { name: "Height" })).toHaveAttribute(
      "href",
      "/biometrics/measurements/height",
    );
    await expect(card.querySelector("a")).toBeNull();
    await expect(weight.closest("a")?.parentElement?.closest("a")).toBeNull();
  },
});

// An input's link leads to its measurement, not to BMI, though the card's link covers the card.
// A scale's change is a bare signed number: a difference, not a value out of its top.
const energies = [readingOf("energy", 5, daysAgo(20)), readingOf("energy", 7, daysAgo(1))];

export const ScaleChange = meta.story({
  args: { readings: energies },
  beforeEach: ({ msw }) => {
    msw.use(...api(energies));
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Energy");
    await waitFor(() => expect(card).toHaveTextContent(`+2 since ${dateOf(daysAgo(20))}`));
  },
});

export const DerivedInputOpensItsMeasurement = meta.story({
  args: { readings: bmiInputs },
  beforeEach: ({ msw }) => {
    msw.use(...api(bmiInputs));
  },
  play: async ({ canvas }) => {
    const item = (await cardOf(canvas, "BMI")).closest("li");
    if (!item) throw new Error("The BMI card is not in the list");
    const heightLink = within(item).getByRole("link", { name: "Height" });
    // Drawn over the card's link, so a pointer reaches it.
    await expect(hitAt(heightLink)).toBe(heightLink);
    await userEvent.click(heightLink);
    await expect(await canvas.findByText("Opened /biometrics/measurements/height")).toBeVisible();
  },
});

// Anywhere else on the BMI card, even its inputs' text, opens BMI.
export const DerivedCardOpensItsMeasurement = meta.story({
  args: { readings: bmiInputs },
  beforeEach: ({ msw }) => {
    msw.use(...api(bmiInputs));
  },
  play: async ({ canvas }) => {
    const item = (await cardOf(canvas, "BMI")).closest("li");
    if (!item) throw new Error("The BMI card is not in the list");
    const card = await cardOf(canvas, "BMI");
    const hit = hitAt(within(item).getByText("Calculated from"));
    await expect(hit).toBe(card);
    if (hit) await userEvent.click(hit);
    await expect(await canvas.findByText("Opened /biometrics/measurements/bmi")).toBeVisible();
  },
});

// BMI is listed with readings, but the server can't calculate it (its height reading is gone):
// it gets no card, never a zero or a blank one.
export const DerivedUnavailable = meta.story({
  args: { readings: bmiInputs },
  beforeEach: ({ msw }) => {
    msw.use(...api(bmiInputs, weights));
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await within(cards).findByRole("link", { name: /^Weight/ });
    await expect(within(cards).queryByRole("link", { name: /^BMI/ })).toBeNull();
  },
});

// Eight measurements recorded, a day apart: the six newest, newest first, and View all under them.
const eight = (
  ["weight", "waist", "hips", "chest", "neck", "thigh", "calf", "energy"] as const
).map((measurement, index) =>
  readingOf(measurement, measurement === "energy" ? 5 : 80, daysAgo(index + 1)),
);

export const NewestFirstAndCapped = meta.story({
  args: { readings: eight },
  beforeEach: ({ msw }) => {
    msw.use(...api(eight));
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(
      within(cards)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Weight", "Waist", "Hips", "Chest", "Neck", "Thigh"]);
    // Only a chosen group says it shows its first few.
    await expect(within(cards).queryByText(/^Showing the first/)).toBeNull();
    const viewAll = within(cards).getByRole("link", { name: "View all measurements" });
    await expect(viewAll).toHaveAttribute("href", "/biometrics/measurements");
    // Under the cards, as the list's last word rather than beside its title.
    const list = within(cards).getByRole("list");
    await expect(
      list.compareDocumentPosition(viewAll) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await expect(viewAll.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      list.getBoundingClientRect().bottom,
    );
  },
});

export const OpensMeasurementDetail = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    msw.use(...api(weights));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await cardOf(canvas, "Weight"));
    await expect(await canvas.findByText("Opened /biometrics/measurements/weight")).toBeVisible();
  },
});

// Before the first reading: no section, rather than an empty one.
export const NothingRecorded = meta.story({
  args: { readings: [] },
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("region", { name: "Your measurements" })).toBeNull();
  },
});

// While the latest values load, the section holds its place: its heading at once, and a spinner
// where the cards will be, never a guess at them.
export const Loading = meta.story({
  args: { readings: weights },
  beforeEach: ({ msw }) => {
    // Ahead of the rest: the first handler that matches answers.
    msw.use(
      http.post(`${API}/listReadings`, async () => {
        await delay("infinite");
        return ok(readingPage());
      }),
      ...api(weights),
    );
  },
  play: async ({ canvas }) => {
    const section = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(await within(section).findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(within(section).queryByRole("list")).toBeNull();
  },
});

/** How often ReadsFail's cards asked for a trend. */
let trendReads = 0;

// Reads that fail: a measurement whose latest reading can't be read gets no card, and a card whose
// trend can't be read keeps its value and date but shows neither a trend nor a guess at one.
export const ReadsFail = meta.story({
  args: { readings: [...weights, ...waists] },
  beforeEach: ({ msw }) => {
    trendReads = 0;
    msw.use(
      http.post(`${API}/listReadings`, async ({ request }) => {
        const { measurement } = listBody.parse(await request.json());
        return measurement === "waist" ? failure() : ok(readingPage(...weights.slice(-1)));
      }),
      http.post(`${API}/metricValues`, () => {
        trendReads += 1;
        return failure();
      }),
    );
  },
  play: async ({ canvas }) => {
    const card = await cardOf(canvas, "Weight");
    await expect(card).toHaveTextContent("81.6 kg");
    await expect(card).toHaveTextContent(`Last recorded ${dateOf(daysAgo(2))}`);
    const cards = canvas.getByRole("region", { name: "Your measurements" });
    await expect(within(cards).queryByRole("link", { name: /^Waist/ })).toBeNull();
    await waitFor(() => expect(trendReads).toBeGreaterThan(0));
    await expect(card.querySelector("svg polyline")).toBeNull();
    await expect(card).not.toHaveTextContent(/history/);
  },
});
