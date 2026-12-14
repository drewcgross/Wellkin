import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  customMeasureOf,
  measureList,
  readingOf,
  readingPage,
  trackingGroupOf,
} from "../../seed.ts";
import type { Measure } from "./display.ts";
import { MeasureCatalogue } from "./measure-catalogue.tsx";

const LIST_READINGS = "/api/capabilities/modules/biometrics/listReadings";

const prefs = { unitSystem: "metric", timeZone: StoryTimeZone.London } as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

const LATEST = [
  readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z"),
  readingOf("waist", 84, "2026-02-20T08:00:00.000Z"),
  readingOf("resting-heart-rate", 58, "2026-02-28T07:00:00.000Z"),
];
const RECORDED = LATEST.map(({ measure }) => measure);
const EVERY = `${measureList().items.length} measures`;

const GROUPS = [
  trackingGroupOf("Morning", ["resting-heart-rate", "weight", "neck"]),
  trackingGroupOf("Shape", ["waist", "hips"]),
];

function Catalogue({
  recorded,
  groups,
  custom = [],
}: {
  recorded: typeof RECORDED;
  groups: ReturnType<typeof trackingGroupOf>[];
  /** The user's own measures, listed after the catalogue's. */
  custom?: Measure[];
}) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics/measures/:measure?",
        element: (
          <MeasureCatalogue
            measures={[...measureList({}, recorded).items, ...custom]}
            groups={groups}
            prefs={prefs}
          />
        ),
      },
    ],
    { initialEntries: ["/biometrics/measures/weight"] },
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

const listBody = z.object({ measure: z.string() });

const meta = preview.meta({
  title: "Biometrics/Measure catalogue",
  component: Catalogue,
  args: { recorded: RECORDED, groups: GROUPS },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_READINGS, async ({ request }) => {
        const { measure } = listBody.parse(await request.json());
        const value = readingPage(...LATEST.filter((reading) => reading.measure === measure));
        return HttpResponse.json({ ok: true, value });
      }),
    );
  },
});

const catalogue = (canvasElement: HTMLElement) =>
  within(within(canvasElement).getByRole("navigation", { name: "Measures" }));
const linkNames = (nav: ReturnType<typeof catalogue>) =>
  nav.queryAllByRole("link").map((link) => link.querySelector("span")?.textContent);

// Every measure, grouped by category in catalogue order; latest values only where recorded.
export const Browse = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    const headings = nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    await expect(headings.slice(0, 3)).toEqual([
      "General",
      "Body circumference",
      "Body composition",
    ]);
    await expect(await nav.findByRole("link", { name: /^Waist\s*84\.0 cm/ })).toBeVisible();
    // Not recorded: no request, no value.
    await expect(nav.getByRole("link", { name: "Neck" })).toBeVisible();
    await expect(nav.queryByRole("button", { name: "Clear search and filters" })).toBeNull();
  },
});

// Search matches descriptions as well as names, and combines with the filters.
export const Filtered = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await userEvent.type(nav.getByRole("searchbox", { name: "Search measures" }), "circumference");
    await expect(nav.getByRole("status")).toHaveTextContent("10 measures");

    await userEvent.click(nav.getByRole("checkbox", { name: "Only measures with readings" }));
    await expect(linkNames(nav)).toEqual(["Waist"]);

    await userEvent.clear(nav.getByRole("searchbox", { name: "Search measures" }));
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Category" }),
      "Cardiovascular",
    );
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Standard or custom" }),
      "Standard",
    );
    await expect(linkNames(nav)).toEqual(["Resting heart rate"]);
    await expect(nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Cardiovascular",
    ]);

    await userEvent.click(nav.getByRole("button", { name: "Clear search and filters" }));
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    await expect(
      nav.getByRole("checkbox", { name: "Only measures with readings" }),
    ).not.toBeChecked();
    await expect(nav.getByRole("combobox", { name: "Category" })).toHaveValue("any");
  },
});

// Nothing matches: say so, and offer the way back.
export const EmptyResult = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Standard or custom" }),
      "Custom",
    );

    await expect(nav.getByText("No measures match your search and filters.")).toBeVisible();
    await expect(nav.getByRole("status")).toHaveTextContent("0 measures");
    await expect(nav.queryAllByRole("link")).toEqual([]);

    await userEvent.click(nav.getByRole("button", { name: "Clear search and filters" }));
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
  },
});

// A user with no readings browses the whole catalogue; nothing is marked as expected or missing.
export const NoReadings = meta.story({
  args: { recorded: [] },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    await expect(nav.getByRole("link", { name: "Weight" })).toBeVisible();

    await userEvent.click(nav.getByRole("checkbox", { name: "Only measures with readings" }));
    await expect(nav.getByText("No measures match your search and filters.")).toBeVisible();
  },
});

// A tracking group lists its members in the group's order, under its name, and combines with
// the other filters; without groups there is nothing to pick.
export const ByTrackingGroup = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await userEvent.selectOptions(nav.getByRole("combobox", { name: "Tracking group" }), "Morning");

    await expect(linkNames(nav)).toEqual(["Resting heart rate", "Weight", "Neck"]);
    await expect(nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Morning",
    ]);
    await expect(nav.getByRole("status")).toHaveTextContent("3 measures");

    await userEvent.click(nav.getByRole("checkbox", { name: "Only measures with readings" }));
    await expect(linkNames(nav)).toEqual(["Resting heart rate", "Weight"]);

    await userEvent.click(nav.getByRole("button", { name: "Clear search and filters" }));
    await expect(nav.getByRole("combobox", { name: "Tracking group" })).toHaveValue("any");
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
  },
});

export const NoTrackingGroups = meta.story({
  args: { groups: [] },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    await expect(nav.queryByRole("combobox", { name: "Tracking group" })).toBeNull();
  },
});

// The user's own measures follow the catalogue's under "Custom", with their names as typed; the
// origin filter keeps them alone, and search matches their own descriptions.
export const WithCustomMeasures = meta.story({
  args: {
    custom: [
      customMeasureOf("Glasses of water", "count", { description: "Each full glass." }),
      customMeasureOf("Grip strength", "mass", { id: "019ca8bb-b5c0-7000-8000-00000000c058" }),
    ],
  },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    const headings = nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    await expect(headings.at(-1)).toBe("Custom");
    await expect(linkNames(nav).slice(-2)).toEqual(["Glasses of water", "Grip strength"]);

    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Standard or custom" }),
      "Custom",
    );
    await expect(nav.getByRole("status")).toHaveTextContent("2 measures");
    // Custom measures have no category to filter by.
    await expect(
      within(nav.getByRole("combobox", { name: "Category" })).queryByRole("option", {
        name: "Custom",
      }),
    ).toBeNull();

    await userEvent.type(nav.getByRole("searchbox", { name: "Search measures" }), "glass");
    await expect(linkNames(nav)).toEqual(["Glasses of water"]);
  },
});
