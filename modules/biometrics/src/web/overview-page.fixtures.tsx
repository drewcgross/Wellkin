// Overview's stories share these: the page over a router, and a fake of the API it uses.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { z } from "zod";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, waitFor, within } from "storybook/test";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  derivedValueOf,
  measurementList,
  metricPointsOf,
  providedCheckIns,
  readingOf,
  readingPage,
  recordingOf,
  trackingGroupOf,
} from "../../seed.ts";
import { OverviewPage } from "./overview-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

export const API = "/api/capabilities/modules/biometrics";
const PREFS_GET = "/api/capabilities/core/prefs/get";

// Kathmandu (UTC+5:45, no DST): 02:15 UTC is 08:00 there.
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a link leads, stood in for by its path. */
function Elsewhere() {
  // Held in a constant: this file is no story, so the lint against literal text applies to it.
  const opened = `Opened ${useLocation().pathname}`;
  return <p>{opened}</p>;
}

export function RoutedOverview() {
  const router = createMemoryRouter(
    [
      { path: "/biometrics", Component: OverviewPage },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/biometrics"] },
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

export type Recording = ReturnType<typeof recordingOf>;

export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

const listBody = z.object({ measurement: z.string() });
const sourceBody = z.object({ trackingGroup: z.string().nullable() });

/** Each source the user chose for their cards, in order. */
export const sourcesSet: (string | null)[] = [];

export const provided = providedCheckIns();
export const [daily, weekly] = provided;

export function api({
  checkIns = provided,
  recordings = [],
  trackingGroups = [],
  overviewSource = null,
  setSourceFails = false,
  setSourceKept,
}: {
  checkIns?: ReturnType<typeof providedCheckIns>;
  recordings?: Recording[];
  trackingGroups?: ReturnType<typeof trackingGroupOf>[];
  /** The tracking group the user chose for their cards, or null for Recently recorded. */
  overviewSource?: string | null;
  /** Whether choosing a source fails, leaving the choice as it was. */
  setSourceFails?: boolean;
  /** Settles once Wellkin keeps a chosen source: until then the choice is saving. */
  setSourceKept?: Promise<void>;
}) {
  let source = overviewSource;
  const readings = recordings.flatMap(({ readings: inRecording }) => inRecording);
  const recorded = [...new Set(readings.map(({ measurement }) => measurement))];
  return [
    http.post(`${API}/listMeasurements`, () => ok(measurementList({}, recorded))),
    // The latest reading of each recorded measurement, for its card; no trends.
    http.post(`${API}/listReadings`, async ({ request }) => {
      const { measurement } = listBody.parse(await request.json());
      const newest = readings
        .filter((reading) => reading.measurement === measurement)
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
      return ok(readingPage(...newest.slice(0, 1)));
    }),
    http.post(`${API}/metricValues`, () => ok(metricPointsOf())),
    // BMI from the recorded weight and height: unavailable without both.
    http.post(`${API}/getDerivedValue`, () => ok(derivedValueOf("bmi", ...readings))),
    http.post(PREFS_GET, () => ok(prefs)),
    http.post(`${API}/listCheckIns`, () => ok({ items: checkIns })),
    http.post(`${API}/listRecordings`, () => ok({ items: recordings, nextCursor: null })),
    http.post(`${API}/listTrackingGroups`, () => ok({ items: trackingGroups })),
    http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: source })),
    http.post(`${API}/setOverviewSource`, async ({ request }) => {
      const { trackingGroup } = sourceBody.parse(await request.json());
      sourcesSet.push(trackingGroup);
      await setSourceKept;
      if (setSourceFails) {
        return HttpResponse.json(
          { ok: false, error: { code: "unavailable", message: "Down" } },
          { status: 503 },
        );
      }
      source = trackingGroup;
      return ok({ trackingGroup: source });
    }),
  ];
}

export const morningWeighIn = (() => {
  const recording = { id: "019ca8bb-b5c0-7000-8000-00000000aaaa", version: 1 };
  const takenAt = "2026-02-28T02:15:00.000Z";
  return recordingOf([
    readingOf("weight", 81.64, takenAt, { recording }),
    readingOf("waist", 90, takenAt, { recording }),
  ]);
})();
export const eveningBodyFat = recordingOf([
  readingOf("body-fat", 22.46, "2026-02-26T14:15:00.000Z"),
]);

/** The names of the measurement cards in `region`, in order. */
export const cardNames = (region: HTMLElement) =>
  within(region)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

/**
 * The "Your measurements" section once its cards have loaded: it shows at once, holding the cards'
 * place until then.
 */
export async function loadedMeasurements(canvas: ReturnType<typeof within>) {
  const region = await canvas.findByRole("region", { name: "Your measurements" });
  await waitFor(() =>
    expect(
      within(region).queryAllByRole("list").length > 0 ||
        within(region).queryByText(/no measurements yet/) !== null,
    ).toBe(true),
  );
  return region;
}
