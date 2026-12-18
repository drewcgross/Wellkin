import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster, toast } from "@wellkin/core/web";
import { delay, HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider, useNavigate } from "react-router";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
  recordingOf,
} from "../../seed.ts";
import { BiometricsLayout } from "./biometrics-layout.tsx";
import { MeasurementsPage } from "./measurements-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const LIST_MEASUREMENTS = `${API}/modules/biometrics/listMeasurements`;
const LIST_READINGS = `${API}/modules/biometrics/listReadings`;
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;
const PREFS_GET = `${API}/core/prefs/get`;
const LIST_TRACKING_GROUPS = `${API}/modules/biometrics/listTrackingGroups`;
const METRIC_VALUES = `${API}/modules/biometrics/metricValues`;

const listBody = z.object({
  measurement: z.string(),
  to: z.string().optional(),
  limit: z.number(),
});
const metricValuesBody = z.object({ metricId: z.string() });
const recordBody = z.object({
  id: z.string(),
  takenAt: z.string(),
  readings: z.tuple([
    z.object({
      id: z.string(),
      measurement: z.literal("weight"),
      value: z.object({ value: z.number(), unit: z.string() }),
    }),
  ]),
});

const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** History, stood in for, with the browser's Back. */
function HistoryStandIn() {
  const navigate = useNavigate();
  return (
    <>
      <p>History page</p>
      <button type="button" onClick={() => void navigate(-1)}>
        Browser back
      </button>
    </>
  );
}

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics",
        Component: BiometricsLayout,
        children: [
          { path: "/biometrics/measurements/:measurement?", Component: MeasurementsPage },
          // Somewhere else in Biometrics, to leave Measurements for and come back from.
          { path: "/biometrics/recordings", Component: HistoryStandIn },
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

type Reading = ReturnType<typeof readingOf>;
type RecordAnswer = (body: { id: string }) => Response | Promise<Response>;

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

const ok = (value: unknown, meta?: unknown) =>
  HttpResponse.json({ ok: true, value, ...(meta ? { meta } : {}) }, { status: meta ? 201 : 200 });
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });

/**
 * A stateful fake of the Biometrics API: a recorded reading becomes the measurement's latest.
 * `answerRecord` overrides the answer to each `recordReadings`; by default it is stored and created.
 */
function api(
  prefs: typeof metric | typeof imperial,
  readings: Reading[] = [],
  answerRecord?: RecordAnswer,
): HttpHandler[] {
  sent.recordReadings = [];
  const stored = [...readings];
  return [
    http.post(LIST_MEASUREMENTS, () =>
      ok(
        measurementList(
          {},
          stored.map(({ measurement }) => measurement),
        ),
      ),
    ),
    http.post(PREFS_GET, () => ok(prefs)),
    http.post(LIST_TRACKING_GROUPS, () => ok({ items: [] })),
    http.post(LIST_READINGS, async ({ request }) => {
      const { measurement, to, limit } = listBody.parse(await request.json());
      // Never more than one page: the stories hold fewer readings than a page.
      const newest = stored
        .filter(
          (reading) =>
            reading.measurement === measurement && (to === undefined || reading.takenAt < to),
        )
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt))
        .slice(0, limit);
      return ok(readingPage(...newest));
    }),
    http.post(METRIC_VALUES, async ({ request }) => {
      const { metricId } = metricValuesBody.parse(await request.json());
      const measurement = metricId.replace("modules.biometrics.", "");
      return ok(metricPointsOf(...stored.filter((reading) => reading.measurement === measurement)));
    }),
    http.post(RECORD_READINGS, async ({ request }) => {
      const sentBody = await request.json();
      sent.recordReadings.push(sentBody);
      const body = recordBody.parse(sentBody);
      if (answerRecord) return answerRecord(body);
      await delay(400);
      // The fakes only record pounds or kilograms; the server stores kilograms.
      const [{ id, measurement, value }] = body.readings;
      const kg = value.unit === "lb" ? value.value * 0.45359237 : value.value;
      const reading = readingOf(measurement, kg, body.takenAt, {
        id,
        recording: { id: body.id, version: 1 },
      });
      stored.push(reading);
      return ok(recordingOf([reading]), { outcome: "created" });
    }),
  ];
}

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const meta = preview.meta({
  title: "Biometrics/Page",
  component: RoutedPage,
  beforeEach: () => () => toast.dismissAll(),
});

export const MeasurementSelected = meta.story({
  args: { path: "/biometrics/measurements/body-fat" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(metric, [
        readingOf("body-fat", 22.9, "2026-02-20T08:00:00.000Z"),
        readingOf("body-fat", 22.46, "2026-02-28T20:00:00.000Z"),
        readingOf("weight", 81.64, "2026-02-27T08:00:00.000Z"),
      ]),
    );
  },
  play: async ({ canvas }) => {
    // The tab names the page visibly; its heading is for navigation only.
    await expect(
      await canvas.findByRole("heading", { level: 2, name: "Measurements" }),
    ).toHaveClass("sr-only");
    // Headings are bold Evergreen, the strong-text token.
    await expect(canvas.getByRole("heading", { level: 1, name: "Biometrics" })).toHaveStyle({
      color: tokenTextColour("text-text-strong"),
      fontWeight: "700",
    });
    const list = canvas.getByRole("navigation", { name: "Measurements" });
    // The catalogue opens on the measurements with readings.
    const links = within(list).getAllByRole("link");
    await expect(links.map((link) => link.querySelector("span")?.textContent)).toEqual([
      "Weight",
      "Body fat",
      undefined,
    ]);

    const active = within(list).getByRole("link", { name: /^Body fat/ });
    await expect(active).toHaveAttribute("aria-current", "page");
    // Active is a tinted card and a bolder name, not colour alone.
    await expect(active).toHaveClass("bg-accent-surface");
    await expect(active.querySelector("span")).toHaveStyle({ fontWeight: "700" });
    // The list shows each measurement's latest value; the detail tells its date.
    await waitFor(() => expect(active).toHaveTextContent(/^Body fat22\.5%$/));
    const weight = within(list).getByRole("link", { name: /^Weight/ });
    await expect(weight.querySelector("span")).toHaveStyle({ fontWeight: "500" });
    await waitFor(() => expect(weight).toHaveTextContent(/^Weight81\.6 kg$/));
    await expect(weight).not.toHaveAttribute("aria-current");

    const detail = canvas.getByRole("region", { name: "Body fat" });
    const detailHeading = within(detail).getByRole("heading", { level: 2 });
    await expect(detailHeading).toHaveTextContent("Body fat");
    await expect(detailHeading).toHaveStyle({ color: tokenTextColour("text-text-strong") });
    // The latest value heads the detail and leads the readings list.
    await waitFor(() =>
      expect(within(detail).getByText("22.5").closest("p")).toHaveTextContent("22.5%"),
    );
    // The readings list loads after the summary; wait for its row.
    await waitFor(() => expect(within(detail).getAllByText("22.5%")).toHaveLength(1));
    await expect(within(detail).getByText("Mar 1", { selector: "time" })).toBeVisible();
    await expect(within(detail).getByRole("link", { name: "Record reading" })).toHaveAttribute(
      "href",
      "/biometrics/measurements/body-fat?record=body-fat",
    );
    // All lists the measurements without readings too.
    await userEvent.click(within(list).getByRole("button", { name: "All" }));
    await expect(within(list).getByRole("link", { name: "Waist" })).toBeVisible();
  },
});

// /biometrics/measurements opens the catalogue with no measurement chosen; nothing is picked for the user.
export const NoneChosen = meta.story({
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("link", { name: "Weight" });
    await expect(weight).not.toHaveAttribute("aria-current");
    await expect(canvas.getByText("Choose a measurement to see its readings.")).toBeVisible();
  },
});

// The catalogue as the user left it survives opening a measurement, and returning to it with the
// browser's Back after leaving; the tabs open Measurements afresh.
export const FiltersSurviveTheTrip = meta.story({
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [readingOf("weight", 80, "2026-02-20T08:00:00.000Z")]));
  },
  play: async ({ canvas }) => {
    const nav = within(await canvas.findByRole("navigation", { name: "Measurements" }));
    await userEvent.click(nav.getByRole("button", { name: "All" }));
    await userEvent.type(nav.getByRole("searchbox", { name: "Find a measurement" }), "wai");
    await userEvent.click(nav.getByRole("link", { name: "Waist" }));
    await canvas.findByRole("region", { name: "Waist" });
    const listed = () => within(canvas.getByRole("navigation", { name: "Measurements" }));
    await expect(listed().getByRole("searchbox", { name: "Find a measurement" })).toHaveValue(
      "wai",
    );

    await userEvent.click(canvas.getByRole("link", { name: "History" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Browser back" }));
    await canvas.findByRole("region", { name: "Waist" });
    await expect(listed().getByRole("searchbox", { name: "Find a measurement" })).toHaveValue(
      "wai",
    );
    await expect(listed().getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(listed().queryByRole("link", { name: "Weight" })).toBeNull();

    await userEvent.click(canvas.getByRole("link", { name: "History" }));
    await userEvent.click(await canvas.findByRole("link", { name: "Measurements" }));
    await expect(
      await listed().findByRole("searchbox", { name: "Find a measurement" }),
    ).toHaveValue("");
    await expect(listed().getByRole("button", { name: "Recorded" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
});

// With readings, so Recorded is the default: All, a search and a category combine, each change
// keeping the others, even when one comes before the last has rendered.
export const FiltersCombine = meta.story({
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [readingOf("weight", 80, "2026-02-20T08:00:00.000Z")]));
  },
  play: async ({ canvas }) => {
    const nav = within(await canvas.findByRole("navigation", { name: "Measurements" }));
    // In one go, as a fast hand or a test runner would: the search lands before All has rendered.
    nav.getByRole("button", { name: "All" }).click();
    void fireEvent.change(nav.getByRole("searchbox", { name: "Find a measurement" }), {
      target: { value: "circumference" },
    });
    await userEvent.click(nav.getByRole("button", { name: "Filters" }));
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Category" }),
      "Body circumference",
    );
    await expect(nav.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    await expect(nav.getByRole("status")).toHaveTextContent("8 measurements");
  },
});

// A link can open the catalogue filtered, by anything but a search.
export const LinkedFiltered = meta.story({
  args: { path: "/biometrics/measurements?category=cardiovascular&show=all" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    const nav = within(await canvas.findByRole("navigation", { name: "Measurements" }));
    await expect(nav.getByRole("heading", { name: "Cardiovascular" })).toBeVisible();
    await expect(nav.getByRole("link", { name: /Resting heart rate/ })).toBeVisible();
    await expect(nav.queryByRole("link", { name: /Weight/ })).toBeNull();
  },
});

// Before the first reading: no latest value, and Record opens the sheet in the user's unit.
export const NoReadings = meta.story({
  args: { path: "/biometrics/measurements/waist" },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial));
  },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Waist" });
    await expect(await within(detail).findByText("No readings yet")).toBeVisible();
    await userEvent.click(within(detail).getByRole("link", { name: "Record reading" }));
    const sheet = await screen.findByRole("dialog", { name: "Waist" });
    const waist = await within(sheet).findByRole("textbox", { name: "Waist" });
    await expect(waist).toHaveValue("");
    await expect(within(sheet).getByText("in")).toBeVisible();
  },
});

/** An element's computed background colour, to compare button emphasis. */
function background(element: HTMLElement): string {
  return getComputedStyle(element).backgroundColor;
}

// The detail names the measurement, describes it and offers to record it; a derived measurement can't be
// recorded, so it offers no Record. Record reading is the view's primary action; the module's
// Record stays secondary, with or without it.
export const DetailActions = meta.story({
  args: { path: "/biometrics/measurements/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [readingOf("weight", 82, "2026-02-01T08:00:00.000Z")]));
  },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Weight" });
    await expect(within(detail).getByText("Your body weight.")).toBeVisible();
    await expect(within(detail).getByRole("link", { name: "Record reading" })).toHaveAttribute(
      "href",
      "/biometrics/measurements/weight?record=weight",
    );
    await expect(within(detail).queryByRole("link", { name: "Edit" })).toBeNull();
    // Record reading is this view's primary action; the module's Record stays secondary.
    const record = canvas.getByRole("link", { name: "Record" });
    const own = within(detail).getByRole("link", { name: "Record reading" });
    const primary = background(own);
    await expect(background(record)).not.toBe(primary);

    const list = canvas.getByRole("navigation", { name: "Measurements" });
    // BMI is not available without a height, so it is listed under All.
    await userEvent.click(within(list).getByRole("button", { name: "All" }));
    await userEvent.click(within(list).getByRole("link", { name: /^BMI/ }));
    const bmi = await canvas.findByRole("region", { name: "BMI" });
    await expect(within(bmi).queryByRole("link", { name: /^Record / })).toBeNull();
    // Nothing to record here, and Record still stays secondary: the frame doesn't change.
    await expect(background(record)).not.toBe(primary);
  },
});

// Recorded from the detail, in the user's unit: the sheet closes on the detail, and the new
// reading becomes the latest, in the detail and the list.
export const RecordAReading = meta.story({
  args: { path: "/biometrics/measurements/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial, [readingOf("weight", 82, "2026-02-01T08:00:00.000Z")]));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: "Record reading" }));
    const sheet = await screen.findByRole("dialog", { name: "Weight" });
    await userEvent.type(await within(sheet).findByRole("textbox", { name: "Weight" }), "180.4");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await expect(await within(sheet).findByRole("button", { name: "Saving…" })).toBeDisabled();
    // The sheet closes once every readings query on the page has refetched: slow on a busy runner.
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 3_000 });
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measurement: "weight", value: { value: 180.4, unit: "lb" } }] },
    ]);
    await within(toastRegion()).findByText("1 reading saved");
    const detail = canvas.getByRole("region", { name: "Weight" });
    // The headline, its number and unit set apart, and the readings table.
    await waitFor(() =>
      expect(within(detail).getByText("180.4").closest("p")).toHaveTextContent("180.4 lb"),
    );
    const readings = within(detail).getByRole("region", { name: "Readings" });
    await waitFor(() => expect(within(readings).getAllByText("180.4 lb")).toHaveLength(1));
    const list = canvas.getByRole("navigation", { name: "Measurements" });
    await waitFor(() =>
      expect(within(list).getByRole("link", { name: /^Weight/ })).toHaveTextContent("180.4 lb"),
    );
  },
});

export const LoadFailed = meta.story({
  args: { path: "/biometrics/measurements/weight" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_MEASUREMENTS, () => failure("internal", 500)),
      ...api(metric),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Couldn't load this page" }),
    ).toBeVisible();
  },
});
