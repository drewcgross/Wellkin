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
import { measureList, readingPage, trackingGroupOf } from "../../seed.ts";
import { MeasuresPage } from "./measures-page.tsx";

const openFilters = (catalogue: HTMLElement) =>
  userEvent.click(within(catalogue).getByRole("button", { name: "Filters" }));

const API = "/api/capabilities";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [{ path: "/biometrics/measures/:measure?", Component: MeasuresPage }],
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const prefs = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 1 };

const SHAPE = trackingGroupOf("Shape", ["hips", "waist"]);

const meta = preview.meta({
  title: "Biometrics/Measures/By tracking group",
  component: RoutedPage,
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/modules/biometrics/listMeasures`, () => ok(measureList())),
      http.post(`${API}/core/prefs/get`, () => ok(prefs)),
      http.post(`${API}/modules/biometrics/listTrackingGroups`, () => ok({ items: [SHAPE] })),
      http.post(`${API}/modules/biometrics/listReadings`, () => ok(readingPage())),
      http.post(`${API}/modules/biometrics/metricValues`, () => ok([])),
    );
  },
});

// Opened from a tracking group, Measures lists only its members, in its order, and shows the
// first of them.
export const OpenedFromATrackingGroup = meta.story({
  args: { path: `/biometrics/measures?trackingGroup=${SHAPE.id}` },
  play: async ({ canvas }) => {
    const catalogue = await canvas.findByRole("navigation", { name: "Measurements" });
    await expect(await within(catalogue).findByRole("link", { name: "Hips" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(within(catalogue).getByRole("combobox", { name: "Tracking group" })).toHaveValue(
      SHAPE.id,
    );
    await expect(
      within(catalogue)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Hips", "Waist"]);
  },
});

// A tracking group deleted since leaves Measures unfiltered, with no measure chosen.
export const TrackingGroupGone = meta.story({
  args: { path: "/biometrics/measures?trackingGroup=019ca8bb-b5c0-7000-9000-ffffffffffff" },
  play: async ({ canvas }) => {
    const catalogue = await canvas.findByRole("navigation", { name: "Measurements" });
    await expect(
      await within(catalogue).findByRole("link", { name: "Weight" }),
    ).not.toHaveAttribute("aria-current");
    await openFilters(catalogue);
    await expect(within(catalogue).getByRole("combobox", { name: "Tracking group" })).toHaveValue(
      "any",
    );
  },
});
