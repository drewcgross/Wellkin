import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock, formatDateAsOf } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { heldResponse } from "../../../../.storybook/held-response.ts";
import preview from "../../../../.storybook/preview.tsx";
import { readAloud } from "../../../../.storybook/read-aloud.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { isRecorded } from "./display.ts";
import { measurementList, metricPointsOf, readingOf, readingPage } from "../../seed.ts";
import { RecordedSummary } from "./measurement-summary.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const metricBody = z.object({ metricId: z.string(), from: z.string().optional() });

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const measurementOf = (measurementId: string) => {
  const found = measurementList()
    .items.filter(isRecorded)
    .find(({ id }) => id === measurementId);
  if (!found) throw new Error(`The catalogue has no ${measurementId} measurement`);
  return found;
};
const TIME_ZONE = StoryTimeZone.London;
const metric = { unitSystem: "metric", timeZone: TIME_ZONE, ...StoryFormats.Default } as const;
const imperial = { unitSystem: "imperial", timeZone: TIME_ZONE, ...StoryFormats.Default } as const;

// The chart ranges end at the injected now, so fixtures are placed relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const clock = fixedClock(NOW);
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const dateOf = (iso: string) => formatDateAsOf(new Date(iso), metric, NOW);

type Reading = ReturnType<typeof readingOf>;

/** The Biometrics read API over `readings`, answering metricValues by `from` as the server does. */
function api(
  readings: Reading[],
  answerValues?: () => Response | Promise<Response>,
): HttpHandler[] {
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
  measurement = "weight",
}: {
  prefs: typeof metric | typeof imperial;
  measurement?: string;
}) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={clock}>
          <TextProvider render={renderText}>
            <RecordedSummary measurement={measurementOf(measurement)} prefs={prefs} />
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
  title: "Biometrics/Measurement summary",
  component: Detail,
  args: { prefs: metric },
});

/** The range's First, Lowest and Highest, as the summary states them. */
const rangeFacts = (canvas: ReturnType<typeof within>) =>
  canvas.getAllByRole("definition").map((item: HTMLElement) => item.textContent);

/** The headline's value, its number set large with the unit smaller beside it. */
async function headline(canvas: ReturnType<typeof within>, number: string, unit: string) {
  const big = await canvas.findByText(number);
  const value = big.closest("p");
  await expect(value).toHaveTextContent(`${number} ${unit}`);
  const symbol = within(value ?? big).getByText(unit);
  await expect(parseFloat(getComputedStyle(symbol).fontSize)).toBeLessThan(
    parseFloat(getComputedStyle(big).fontSize),
  );
  return value;
}

// A quantity, opening on 3M: "Latest reading" with its date across from it, then its value large
// below them, the change
// since the range's first reading in neutral words, the chart, and the range's First, Lowest and
// Highest.
export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([old, ...recent]));
  },
  play: async ({ canvas }) => {
    const value = await headline(canvas, "81.6", "kg");
    const label = canvas.getByText("Latest reading", { exact: true });
    const taken = canvas.getByText(dateOf(recent[3]?.takenAt ?? ""), { selector: "time" });
    await expect(taken).toBeVisible();
    // Label on the left, date on the right, in one row above the value.
    const labelBox = label.getBoundingClientRect();
    const takenBox = taken.getBoundingClientRect();
    await expect(takenBox.left).toBeGreaterThan(labelBox.right);
    await expect(Math.abs(takenBox.top - labelBox.top)).toBeLessThan(8);
    await expect(value?.getBoundingClientRect().top).toBeGreaterThanOrEqual(labelBox.bottom);
    const card = await canvas.findByRole("region", { name: "Weight over time" });
    await expect(within(card).getByRole("button", { name: "3M", pressed: true })).toBeVisible();
    await expect(
      await canvas.findByText(`\u22121.8 kg since ${dateOf(recent[0]?.takenAt ?? "")}`),
    ).toBeVisible();
    // The chart's caption: the selected period, then the span its readings cover and how many.
    await expect(
      within(card).getByText("Selected period: Dec 1, 2025 – Mar 1, 2026"),
    ).toBeVisible();
    await expect(
      within(card).getByText(/^4 readings: Dec 11, 2025\s–\sFeb 27, 2026$/),
    ).toBeVisible();
    await expect(within(card).getByRole("heading", { name: "In this period" })).toBeVisible();
    const terms = within(card).getAllByRole("term");
    await expect(terms.map((item) => item.textContent)).toEqual(["First", "Lowest", "Highest"]);
    // First, Lowest and Highest sit side by side in one compact row.
    for (const items of [terms, within(card).getAllByRole("definition")]) {
      const tops = items.map((item) => item.getBoundingClientRect().top);
      await expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(8);
    }
    await expect(rangeFacts(within(card))).toEqual([
      `83.4 kg on ${dateOf(recent[0]?.takenAt ?? "")}`,
      `81.6 kg on ${dateOf(recent[3]?.takenAt ?? "")}`,
      `83.4 kg on ${dateOf(recent[0]?.takenAt ?? "")}`,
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
    await expect(canvas.getByText(/^\u22124\.0 lb since /)).toBeVisible();
  },
});

// Changing range refetches, and the change and facts follow it; All starts at the first reading.
export const ChangeRange = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([old, ...recent]));
  },
  play: async ({ canvas }) => {
    await canvas.findByText(/^\u22121\.8 kg since /);
    await userEvent.click(canvas.getByRole("button", { name: "1M" }));
    await expect(
      await canvas.findByText(`\u22120.6 kg since ${dateOf(recent[2]?.takenAt ?? "")}`),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "All" }));
    await expect(
      await canvas.findByText(`\u22123.5 kg since ${dateOf(old.takenAt)}`),
    ).toBeVisible();
    await expect(canvas.getAllByRole("definition")[2]).toHaveTextContent(
      `85.1 kg on ${dateOf(old.takenAt)}`,
    );
  },
});

// Back where the range started: the change is stated as none, not as a signed zero.
export const NoChange = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api([readingOf("weight", 82.4, daysAgo(30)), readingOf("weight", 82.4, daysAgo(1))]),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(`No change since ${dateOf(daysAgo(30))}`)).toBeVisible();
  },
});

// Nothing in the range: the latest reading, but no change, no axes and no facts; the picker still
// works.
export const NoneInRange = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([old]));
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText("No readings in this period.")).toBeVisible();
    await expect(canvas.getByText("Selected period: Dec 1, 2025 – Mar 1, 2026")).toBeVisible();
    await expect(canvas.queryByText(/readings?: /)).toBeNull();
    // The latest reading is the headline, so the empty chart doesn't repeat it.
    await expect(canvas.getAllByText(/85\.1/)).toHaveLength(1);
    await headline(canvas, "85.1", "kg");
    await expect(canvas.queryByText(/ since /)).toBeNull();
    await expect(canvas.queryByRole("definition")).toBeNull();
    await expect(canvasElement.querySelector("svg.recharts-surface")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "1Y" }));
    await waitFor(() =>
      expect(rangeFacts(canvas)).toEqual(Array(3).fill(`85.1 kg on ${dateOf(old.takenAt)}`)),
    );
  },
});

// One reading in range: a single dot; it is the first, lowest and highest, and there is no change.
export const SinglePoint = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([readingOf("weight", 82.4, daysAgo(10))]));
  },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() =>
      expect(rangeFacts(canvas)).toEqual(Array(3).fill(`82.4 kg on ${dateOf(daysAgo(10))}`)),
    );
    await expect(canvas.getByText(`1 reading: ${dateOf(daysAgo(10))}`)).toBeVisible();
    await expect(canvas.queryByText(/ since /)).toBeNull();
    await waitFor(() =>
      expect(canvasElement.querySelectorAll(".recharts-line-dots circle")).toHaveLength(1),
    );
  },
});

// Never recorded: no latest value and no chart, a pointer to recording one instead.
export const NeverLogged = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No readings yet")).toBeVisible();
    await expect(
      await canvas.findByText("Record a reading to start seeing it over time."),
    ).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Weight over time" })).toBeNull();
    await expect(canvas.queryByRole("group", { name: "Range" })).toBeNull();
  },
});

/** LatestLoading's latest reading, held until the play releases it. */
const latestRead = heldResponse();

// The latest reading still loading: nothing for the first moment so a fast load never flashes,
// then the shared loading spinner where the summary goes, never "No readings yet". The summary
// replaces it.
export const LatestLoading = meta.story({
  beforeEach: ({ msw }) => {
    latestRead.hold();
    msw.use(
      // Answers nothing once released, so the request falls through to the API's own answer.
      http.post(`${API}/modules/biometrics/listReadings`, async () => {
        await latestRead.arrived();
      }),
      ...api(recent),
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("status")).toBeNull();
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(canvas.queryByText("No readings yet")).toBeNull();

    latestRead.release();
    await headline(canvas, "81.6", "kg");
    await expect(canvas.queryByRole("status")).toBeNull();
  },
});

const failure = () =>
  HttpResponse.json({ ok: false, error: { code: "internal", message: "Failed" } }, { status: 500 });

// The latest reading fails to load: say so where the summary goes and offer Try again, so a
// failure never reads as no readings. While it tries again the loading spinner shows instead.
export const LatestFailed = meta.story({
  beforeEach: ({ msw }) => {
    let attempts = 0;
    latestRead.hold();
    msw.use(
      http.post(`${API}/modules/biometrics/listReadings`, async () => {
        attempts += 1;
        if (attempts === 1) return failure();
        // Answers nothing once released, so the request falls through to the API's own answer.
        await latestRead.arrived();
        return undefined;
      }),
      ...api(recent),
    );
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load the latest reading. Your data is safe.");
    await expect(canvas.queryByText("No readings yet")).toBeNull();
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();

    latestRead.release();
    await headline(canvas, "81.6", "kg");
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});

// A later refetch of the latest reading fails: the summary already shown stays, with no alert.
let latestReads = 0;
export const LatestRefetchFails = meta.story({
  beforeEach: ({ msw }) => {
    latestReads = 0;
    msw.use(
      http.post(`${API}/modules/biometrics/listReadings`, () => {
        latestReads += 1;
        return latestReads === 1 ? undefined : failure();
      }),
      ...api(recent),
    );
  },
  play: async ({ canvas }) => {
    await headline(canvas, "81.6", "kg");
    // Coming back to the window refetches it.
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await waitFor(() => expect(latestReads).toBe(2));
    // Give the failed refetch time to show, were it to.
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect(canvas.queryByRole("alert")).toBeNull();
    await headline(canvas, "81.6", "kg");
  },
});

// The points still loading: the period is known, so it's stated; nothing else waits in its place.
export const Loading = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(recent, () => new Promise<Response>(() => {})));
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      await canvas.findByText("Selected period: Dec 1, 2025 – Mar 1, 2026"),
    ).toBeVisible();
    await expect(canvas.queryByText(/readings?: /)).toBeNull();
    await expect(canvas.queryByRole("heading", { name: "In this period" })).toBeNull();
    await expect(canvasElement.querySelector("svg.recharts-surface")).toBeNull();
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
    // The period doesn't depend on the readings, so it stays; their span waits for them.
    await expect(canvas.getByText("Selected period: Dec 1, 2025 – Mar 1, 2026")).toBeVisible();
    await expect(canvas.queryByText(/readings?: /)).toBeNull();
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await expect(await canvas.findByText(/^\u22121\.8 kg since /)).toBeVisible();
  },
});

// A scale: the y-axis is fixed to 0–10 however the ratings fall, each end labelled with what it
// means, and the labels repeated as text below the chart. The change is in the scale's own steps.
// Each value reads "N / max", read aloud "N out of max": a screen reader would say "slash". A
// change is a difference, not a value out of the top, so it is a bare signed number.
export const Scale = meta.story({
  args: { measurement: "pain" },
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
    const latest = await canvas.findByText("4 / 10");
    await expect(latest).toBeVisible();
    await expect(readAloud(latest.closest("p") ?? latest)).toBe("4 out of 10");
    const since = dateOf(daysAgo(40));
    const change = await canvas.findByText(`+1 since ${since}`);
    await expect(change).toBeVisible();
    await expect(readAloud(change)).toBe(`+1 since ${since}`);
    await expect(canvas.getByText("0 = None, 10 = Worst imaginable")).toBeVisible();
    const yTicks = () =>
      [...canvasElement.querySelectorAll(".recharts-yAxis-tick-labels text, .yAxis text")].map(
        (tick) => tick.textContent,
      );
    await waitFor(() => expect(yTicks()).toEqual(["0", "2", "4", "6", "8", "10"]));
    await expect(canvas.getByText("None")).toBeInTheDocument();
    await expect(canvas.getByText("Worst imaginable")).toBeInTheDocument();
    const facts = canvas.getAllByRole("definition");
    await expect(facts.map((fact) => readAloud(fact))).toEqual([
      `3 out of 10 on ${since}`,
      `3 out of 10 on ${dateOf(daysAgo(40))}`,
      `5 out of 10 on ${dateOf(daysAgo(20))}`,
    ]);
    await expect(within(facts[0] ?? canvasElement).getByText("3 / 10")).toBeVisible();
  },
});
