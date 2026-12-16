import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, metricPointsOf, readingOf, readingPage } from "../../seed.ts";
import { MeasurementsPage } from "./measurements-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
  version: 1,
} as const;
const WEIGHT = readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z");

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** The Measurements tab at `path`, in a page `width` pixels wide: a phone's, or a desktop's. */
function Sized({ path, width }: { path: string; width: number }) {
  const router = createMemoryRouter(
    [{ path: "/biometrics/measurements/:measurement?", Component: MeasurementsPage }],
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <div style={{ width }}>
            <RouterProvider router={router} />
          </div>
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

const meta = preview.meta({
  title: "Biometrics/Measurements layout",
  component: Sized,
  args: { path: "/biometrics/measurements", width: 360 },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/modules/biometrics/listMeasurements`, () =>
        ok(measurementList({}, ["weight"])),
      ),
      http.post(`${API}/core/prefs/get`, () => ok(prefs)),
      http.post(`${API}/modules/biometrics/listTrackingGroups`, () => ok({ items: [] })),
      http.post(`${API}/modules/biometrics/listReadings`, () => ok(readingPage(WEIGHT))),
      http.post(`${API}/modules/biometrics/metricValues`, () => ok(metricPointsOf(WEIGHT))),
    );
  },
});

const catalogue = (canvasElement: HTMLElement) =>
  within(canvasElement).queryByRole("navigation", { name: "Measurements" });

// On a phone, Measurements opens on the catalogue alone, at full width.
export const PhoneList = meta.story({
  play: async ({ canvas, canvasElement }) => {
    const nav = await canvas.findByRole("navigation", { name: "Measurements" });
    await expect(nav.getBoundingClientRect().width).toBeGreaterThan(300);
    await expect(canvas.getByText("Choose a measurement to see its readings.")).not.toBeVisible();
    await expect(catalogue(canvasElement)).toBeVisible();
  },
});

// Choosing a measurement on a phone shows its detail alone, with a link back to the list.
export const PhoneDetail = meta.story({
  play: async ({ canvas, canvasElement }) => {
    const nav = await canvas.findByRole("navigation", { name: "Measurements" });
    await userEvent.click(within(nav).getByRole("link", { name: /^Weight/ }));

    await expect(await canvas.findByRole("region", { name: "Weight" })).toBeVisible();
    await expect(catalogue(canvasElement)).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "All measurements" }));

    await expect(await canvas.findByRole("navigation", { name: "Measurements" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Weight" })).toBeNull();
  },
});

// On a wide page the catalogue sits beside the detail, with no link back.
export const WideDetail = meta.story({
  args: { path: "/biometrics/measurements/weight", width: 1024 },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Weight" });
    const nav = canvas.getByRole("navigation", { name: "Measurements" });
    await expect(nav.getBoundingClientRect().right).toBeLessThanOrEqual(
      detail.getBoundingClientRect().left,
    );
    await expect(canvas.queryByRole("link", { name: "All measurements" })).toBeNull();
  },
});

// On a wide page with no measurement chosen, the detail's place invites a choice.
export const WideNoneChosen = meta.story({
  args: { width: 1024 },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Choose a measurement to see its readings."),
    ).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Measurements" })).toBeVisible();
  },
});
