// The recording sheet's stories share these: the sheet over a stand-in page, and a fake of the API
// it uses.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { screen, userEvent, within } from "storybook/test";
import { z } from "zod";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  measurementList,
  providedCheckIns,
  readingOf,
  readingPage,
  recordingOf,
} from "../../seed.ts";
import { BiometricsLayout } from "./biometrics-layout.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
export const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;

const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
export const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** The page under the sheet, stood in for by its URL. */
function Page() {
  const { pathname, search } = useLocation();
  // Held in a constant: this file is no story, so the lint against literal text applies to it.
  const shown = `Showing ${pathname}${search}`;
  return <p>{shown}</p>;
}

export function Routed({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics",
        Component: BiometricsLayout,
        children: [{ path: "*", Component: Page }],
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

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
export const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
export const toastRegion = () =>
  within(document.body).getByRole("region", { name: /Notifications/ });

/** The user's latest weight: Feb 27 in Kathmandu. Never offered as the new value. */
const lastWeight = readingOf("weight", 81.64, "2026-02-27T08:00:00.000Z");

const listBody = z.object({ measurement: z.string() });
const recordBody = z.object({
  id: z.string(),
  takenAt: z.string(),
  readings: z.array(
    z.object({
      id: z.string(),
      measurement: z.enum(["weight", "body-fat", "waist", "resting-heart-rate"]),
      value: z.object({ value: z.number() }),
    }),
  ),
});

export const [, weekly] = providedCheckIns();

/** What the stories' API received, reset by `api` before each story. */
export const sent: { recordReadings: unknown[] } = { recordReadings: [] };

/** A fake of the API the sheet uses; `answerRecord` overrides how each recording is answered. */
export function api(answerRecord?: (attempt: number) => Response | undefined) {
  sent.recordReadings = [];
  let attempts = 0;
  return [
    http.post(`${API}/modules/biometrics/listMeasurements`, () =>
      ok(measurementList({}, ["weight"])),
    ),
    http.post(`${API}/core/prefs/get`, () => ok(metric)),
    http.post(`${API}/modules/biometrics/listCheckIns`, () => ok({ items: [weekly] })),
    http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
      const { measurement } = listBody.parse(await request.json());
      return ok(measurement === "weight" ? readingPage(lastWeight) : readingPage());
    }),
    http.post(RECORD_READINGS, async ({ request }) => {
      const json = await request.json();
      sent.recordReadings.push(json);
      attempts += 1;
      const answer = answerRecord?.(attempts);
      if (answer) return answer;
      const body = recordBody.parse(json);
      const readings = body.readings.map(({ id, measurement, value }) =>
        readingOf(measurement, value.value, body.takenAt, { id }),
      );
      return ok(recordingOf(readings));
    }),
  ];
}

/** The sheet, once its form has loaded. */
export async function sheetNamed(name: string) {
  const sheet = await screen.findByRole("dialog", { name });
  await within(sheet).findByRole("button", { name: /^Save/ });
  return sheet;
}

export async function addMeasurement(sheet: HTMLElement, name: string) {
  await userEvent.selectOptions(
    within(sheet).getByRole("combobox", { name: "Add a measurement" }),
    name,
  );
  await userEvent.click(within(sheet).getByRole("button", { name: "Add" }));
}
