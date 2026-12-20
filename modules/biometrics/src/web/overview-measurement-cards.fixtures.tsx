import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock, formatDateAsOf } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { within } from "storybook/test";
import { z } from "zod";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  derivedPointsOf,
  derivedValueOf,
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
  trackingGroupOf,
} from "../../seed.ts";
import { OverviewMeasurementCards } from "./overview-measurement-cards.tsx";
import { API, loadedMeasurements, ok } from "./overview-page.fixtures.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

/** The harness Overview's measurement card stories share: the cards over a fake read API. */
export const listBody = z.object({ measurement: z.string() });
const metricBody = z.object({
  metricId: z.string(),
  from: z.string().optional(),
});

// Kathmandu (UTC+5:45, no DST): dates are the user's, not UTC's.
const TIME_ZONE = StoryTimeZone.Kathmandu;
const prefs = {
  unitSystem: "metric",
  timeZone: TIME_ZONE,
  ...StoryFormats.Default,
} as const;

const renderText = createTextRenderer({
  bundled: { ...coreCatalogue, ...biometricsMessages },
});

// The sparkline's window ends at the injected now, so the fixtures are dated relative to it.
const NOW = new Date("2026-03-01T09:30:00Z");
const DAY = 24 * 60 * 60 * 1000;
export const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
export const dateOf = (iso: string) => formatDateAsOf(new Date(iso), prefs, NOW);

export type Reading = ReturnType<typeof readingOf>;

export const failure = () =>
  HttpResponse.json({ ok: false, error: { code: "internal", message: "Failed" } }, { status: 500 });

/** A tracking group the user made, for the picker to list. */
export const shape = trackingGroupOf("Shape", ["body-fat", "waist", "weight"]);

/**
 * The read API over the user's stored `readings`; `derived` overrides BMI's inputs. `groups` are
 * the user's tracking groups; the source is the group `source` names, or Recently recorded.
 */
export function api(
  readings: Reading[],
  derived: Reading[] = readings,
  groups: ReturnType<typeof trackingGroupOf>[] = [],
  source: string | null = null,
): HttpHandler[] {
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
    http.post(`${API}/listTrackingGroups`, () => ok({ items: groups })),
    http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: source })),
  ];
}

/** Where a link leads, stood in for by its path. */
function Elsewhere() {
  // Held in a constant: this file is no story, so the lint against literal text applies to it.
  const opened = `Opened ${useLocation().pathname}`;
  return <p>{opened}</p>;
}

/** The cards over a user who has recorded the measurements in `readings`. */
export function Cards({ readings }: { readings: readonly Reading[] }) {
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

export const cardOf = async (canvas: ReturnType<typeof within>, name: string) => {
  const cards = await loadedMeasurements(canvas);
  return within(cards).getByRole("link", { name: new RegExp(`^${name}`) });
};

// Weight trending down over the window: its latest value, when it was collected, and its trend.
export const weights = [
  readingOf("weight", 84.2, daysAgo(80)),
  readingOf("weight", 83.4, daysAgo(50)),
  readingOf("weight", 81.6, daysAgo(2)),
];
