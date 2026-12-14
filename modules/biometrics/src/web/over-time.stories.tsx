import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock, formatDate } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { isRecorded } from "./display.ts";
import { measureList, metricPointsOf, readingOf, readingPage } from "../../seed.ts";
import { OverTime } from "./over-time.tsx";

const API = "/api/capabilities";
const metricBody = z.object({ metricId: z.string(), from: z.string().optional() });

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const measureOf = (measureId: string) => {
  const found = measureList()
    .items.filter(isRecorded)
    .find(({ id }) => id === measureId);
  if (!found) throw new Error(`The catalogue has no ${measureId} measure`);
  return found;
};
const TIME_ZONE = StoryTimeZone.London;
const metric = { unitSystem: "metric", timeZone: TIME_ZONE } as const;
const imperial = { unitSystem: "imperial", timeZone: TIME_ZONE } as const;

// The chart ranges end at the injected now, so fixtures are placed relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const clock = fixedClock(NOW);
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const dateOf = (iso: string) => formatDate(new Date(iso), TIME_ZONE);

type Reading = ReturnType<typeof readingOf>;

/** The Biometrics read API over `readings`, answering metricValues by `from` as the server does. */
function api(readings: Reading[], answerValues?: () => Response): HttpHandler[] {
  const newestFirst = readings.toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
  return [
    http.post(`${API}/modules/biometrics/listReadings`, () =>
      HttpResponse.json({ ok: true, value: readingPage(...newestFirst.slice(0, 1)) }),
    ),
    http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
      if (answerValues) return answerValues();
      const { from } = metricBody.parse(await request.json());
      const inRange = readings.filter(({ takenAt }) => from === undefined || takenAt >= from);
      return HttpResponse.json({ ok: true, value: metricPointsOf(...inRange) });
    }),
  ];
}

function Detail({
  prefs,
  measure = "weight",
}: {
  prefs: typeof metric | typeof imperial;
  measure?: string;
}) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={clock}>
          <TextProvider render={renderText}>
            <OverTime measure={measureOf(measure)} prefs={prefs} />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const recent = [
  readingOf("weight", 83.4, daysAgo(80)),
  readingOf("weight", 82.9, daysAgo(50)),
  readingOf("weight", 82.2, daysAgo(20)),
  readingOf("weight", 81.6, daysAgo(2)),
];
const old = readingOf("weight", 85.1, daysAgo(200));

const meta = preview.meta({
  title: "Biometrics/Over time",
  component: Detail,
  args: { prefs: metric },
});

// Opens on 3M: the chart and its visible summary of the readings in range.
export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([old, ...recent]));
  },
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("region", { name: "Over time" });
    await expect(within(card).getByRole("button", { name: "3M", pressed: true })).toBeVisible();
    await expect(await within(card).findByText(/^4 readings in the last 3 months, /)).toBeVisible();
    const facts = within(card)
      .getAllByRole("definition")
      .map((item) => item.textContent);
    await expect(facts).toEqual([
      `83.4 kg on ${dateOf(recent[0]?.takenAt ?? "")}`,
      `81.6 kg on ${dateOf(recent[3]?.takenAt ?? "")}`,
      `83.4 kg on ${dateOf(recent[0]?.takenAt ?? "")}`,
      `81.6 kg on ${dateOf(recent[3]?.takenAt ?? "")}`,
    ]);
  },
});

// The same readings in the user's unit system.
export const Imperial = meta.story({
  args: { prefs: imperial },
  beforeEach: ({ msw }) => {
    msw.use(...api(recent));
  },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getAllByRole("definition")[0]).toHaveTextContent(/^183\.9 lb on /),
    );
  },
});

// Changing range refetches; All starts at the first reading.
export const ChangeRange = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([old, ...recent]));
  },
  play: async ({ canvas }) => {
    await canvas.findByText(/^4 readings in the last 3 months/);
    await userEvent.click(canvas.getByRole("button", { name: "1M" }));
    await expect(await canvas.findByText(/^2 readings in the last month, /)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "All" }));
    await expect(
      await canvas.findByText(new RegExp(`^5 readings in all, ${dateOf(old.takenAt)} to `)),
    ).toBeVisible();
  },
});

// Nothing in the range: no axes, the latest reading, and the picker still works.
export const NoneInRange = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([old]));
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      await canvas.findByText(
        `No readings in the last 3 months. Latest: 85.1 kg on ${dateOf(old.takenAt)}`,
      ),
    ).toBeVisible();
    await expect(canvasElement.querySelector("svg.recharts-surface")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "1Y" }));
    await expect(await canvas.findByText(/^1 reading in the last year, /)).toBeVisible();
  },
});

// One reading in range: a single dot, and the summary reads "1 reading".
export const SinglePoint = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([readingOf("weight", 82.4, daysAgo(10))]));
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText(/^1 reading in the last 3 months, /)).toBeVisible();
    await waitFor(() =>
      expect(canvasElement.querySelectorAll(".recharts-line-dots circle")).toHaveLength(1),
    );
  },
});

// Never logged: no chart card, a pointer to Quick log instead.
export const NeverLogged = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Log a reading with Quick log to start seeing it over time."),
    ).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Over time" })).toBeNull();
    await expect(canvas.queryByRole("group", { name: "Range" })).toBeNull();
  },
});

// The points fail to load: say so inside the card and offer Try again.
export const Failed = meta.story({
  beforeEach: ({ msw }) => {
    let attempts = 0;
    msw.use(
      ...api(recent, () => {
        attempts += 1;
        return attempts === 1
          ? HttpResponse.json(
              { ok: false, error: { code: "internal", message: "Failed" } },
              { status: 500 },
            )
          : HttpResponse.json({ ok: true, value: metricPointsOf(...recent) });
      }),
    );
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load the chart.");
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await expect(await canvas.findByText(/^4 readings in the last 3 months/)).toBeVisible();
  },
});

// A scale: the y-axis is fixed to 0–10 however the ratings fall, each end labelled with what it
// means, and the labels repeated as text below the chart.
export const Scale = meta.story({
  args: { measure: "pain" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...api([
        readingOf("pain", 3, daysAgo(40)),
        readingOf("pain", 5, daysAgo(20)),
        readingOf("pain", 4, daysAgo(2)),
      ]),
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText(/^3 readings in the last 3 months, /)).toBeVisible();
    await expect(canvas.getByText("0 = None, 10 = Worst imaginable")).toBeVisible();
    const yTicks = () =>
      [...canvasElement.querySelectorAll(".recharts-yAxis-tick-labels text, .yAxis text")].map(
        (tick) => tick.textContent,
      );
    await waitFor(() => expect(yTicks()).toEqual(["0", "2", "4", "6", "8", "10"]));
    await expect(canvas.getByText("None")).toBeInTheDocument();
    await expect(canvas.getByText("Worst imaginable")).toBeInTheDocument();
    const facts = canvas.getAllByRole("definition").map((item) => item.textContent);
    await expect(facts[0]).toBe(`3 on ${dateOf(daysAgo(40))}`);
  },
});
