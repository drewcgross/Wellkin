import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  customMeasurementOf,
  measurementList,
  readingOf,
  readingPage,
  trackingGroupOf,
} from "../../seed.ts";
import type { Measurement } from "./display.ts";
import { MeasurementCatalogue } from "./measurement-catalogue.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const LIST_READINGS = "/api/capabilities/modules/biometrics/listReadings";

const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
} as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

const LATEST = [
  readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z"),
  readingOf("waist", 84, "2026-02-20T08:00:00.000Z"),
  readingOf("resting-heart-rate", 58, "2026-02-28T07:00:00.000Z"),
];
const RECORDED = LATEST.map(({ measurement }) => measurement);
const EVERY = `${measurementList().items.length} measurements`;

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
  /** The user's own measurements, listed after the catalogue's. */
  custom?: Measurement[];
}) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics/measurements/:measurement?",
        element: (
          <MeasurementCatalogue
            measurements={[...measurementList({}, recorded).items, ...custom]}
            groups={groups}
            prefs={prefs}
          />
        ),
      },
    ],
    { initialEntries: ["/biometrics/measurements/weight"] },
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

const listBody = z.object({ measurement: z.string() });

const meta = preview.meta({
  title: "Biometrics/Measurement catalogue",
  component: Catalogue,
  args: { recorded: RECORDED, groups: GROUPS },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_READINGS, async ({ request }) => {
        const { measurement } = listBody.parse(await request.json());
        const value = readingPage(
          ...LATEST.filter((reading) => reading.measurement === measurement),
        );
        return HttpResponse.json({ ok: true, value });
      }),
    );
  },
});

const catalogue = (canvasElement: HTMLElement) =>
  within(within(canvasElement).getByRole("navigation", { name: "Measurements" }));
type Nav = ReturnType<typeof catalogue>;
const linkNames = (nav: Nav) =>
  nav.queryAllByRole("link").flatMap((link) => link.querySelector("span")?.textContent ?? []);
const showAll = (nav: Nav) => userEvent.click(nav.getByRole("button", { name: "All" }));
const openFilters = (nav: Nav) => userEvent.click(nav.getByRole("button", { name: "Filters" }));

// A user with readings starts on the measurements they have recorded; All shows every measurement, grouped
// by category in catalogue order, with latest values only where recorded.
export const Browse = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    const recorded = nav.getByRole("button", { name: "Recorded" });
    const all = nav.getByRole("button", { name: "All" });
    await expect(recorded).toHaveAttribute("aria-pressed", "true");
    await expect(all).toHaveAttribute("aria-pressed", "false");
    // All holds no count: how many are listed is shown under the toggle.
    await expect(nav.getByRole("status")).toHaveTextContent("3 measurements");
    await expect(nav.getByRole("status")).toBeVisible();
    await expect(linkNames(nav)).toEqual(["Weight", "Waist", "Resting heart rate"]);

    await userEvent.click(all);
    await expect(all).toHaveAttribute("aria-pressed", "true");
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    const headings = nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    await expect(headings.slice(0, 3)).toEqual([
      "General",
      "Body circumference",
      "Body composition",
    ]);
    // An item is its name and latest value: the date is the detail's to tell.
    await expect(await nav.findByRole("link", { name: /^Waist\s*84\.0 cm$/ })).toBeVisible();
    // Not recorded: no request, no value.
    await expect(nav.getByRole("link", { name: "Neck" })).toBeVisible();
    // Nothing narrows the list, so there is nothing to clear.
    await expect(nav.queryByRole("button", { name: "Clear filters" })).toBeNull();
    await expect(nav.queryByRole("button", { name: "Clear search" })).toBeNull();
    await expect(nav.queryByRole("button", { name: "Clear search and filters" })).toBeNull();
  },
});

// A scale's latest value reads "N / max", read aloud "N out of max".
export const ScaleLatest = meta.story({
  args: { recorded: ["pain"] },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_READINGS, () =>
        HttpResponse.json({
          ok: true,
          value: readingPage(readingOf("pain", 3, "2026-02-27T08:00:00.000Z")),
        }),
      ),
    );
  },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    const pain = await nav.findByRole("link", { name: /^Pain\s*3 out of 10$/ });
    await expect(within(pain).getByText("3 / 10")).toBeVisible();
  },
});

const follows = (first: HTMLElement, then: HTMLElement) =>
  Boolean(first.compareDocumentPosition(then) & Node.DOCUMENT_POSITION_FOLLOWING);

// The search box is always on show, above the list, and names itself in its placeholder; Filters
// and New measurement close the list, and a custom measurement is made from the catalogue.
export const SearchAndNewMeasurement = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    const search = nav.getByRole("searchbox", { name: "Find a measurement" });
    await expect(search).toBeVisible();
    await expect(search).toHaveAttribute("placeholder", "Find a measurement");
    const selected = nav.getByRole("link", { name: /^Weight/ });
    await expect(selected).toHaveAttribute("aria-current", "page");
    await expect(follows(search, selected)).toBe(true);
    const lastItem = (await nav.findAllByRole("listitem")).at(-1);
    const filters = nav.getByRole("button", { name: "Filters" });
    const newMeasurement = nav.getByRole("link", { name: "New measurement" });
    await expect(lastItem && follows(lastItem, filters)).toBe(true);
    await expect(follows(filters, newMeasurement)).toBe(true);
    await expect(newMeasurement).toHaveAttribute("href", "/biometrics/measurements/new");
  },
});

// Category, origin and tracking group sit behind Filters, which says how many are on while closed.
export const FiltersDisclosure = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    const filters = nav.getByRole("button", { name: "Filters" });
    await expect(filters).toHaveAttribute("aria-expanded", "false");
    await expect(nav.queryByRole("combobox", { name: "Category" })).toBeNull();

    await userEvent.click(filters);
    await expect(filters).toHaveAttribute("aria-expanded", "true");
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Category" }),
      "Cardiovascular",
    );
    await expect(linkNames(nav)).toEqual(["Resting heart rate"]);

    await userEvent.click(filters);
    await expect(nav.queryByRole("combobox", { name: "Category" })).toBeNull();
    // The count follows the button's fixed label; its description says what the count is.
    await expect(filters).toHaveTextContent(/^Filters\s*\(1\)$/);
    await expect(filters).toHaveAccessibleName("Filters");
    await expect(filters).toHaveAccessibleDescription("1 filter on");
    await expect(linkNames(nav)).toEqual(["Resting heart rate"]);
  },
});

// Search matches descriptions as well as names, and combines with the toggle and the filters.
// The clear icon in the search box clears the search alone; Clear filters, by the count, clears the
// filters alone. Neither resets the toggle.
export const Filtered = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await showAll(nav);
    await userEvent.type(
      nav.getByRole("searchbox", { name: "Find a measurement" }),
      "circumference",
    );
    await expect(nav.getByRole("status")).toHaveTextContent("10 measurements");

    await userEvent.click(nav.getByRole("button", { name: "Recorded" }));
    await expect(linkNames(nav)).toEqual(["Waist"]);
    // A search is no filter: Clear filters waits for one.
    await expect(nav.queryByRole("button", { name: "Clear filters" })).toBeNull();

    await userEvent.click(nav.getByRole("button", { name: "Clear search" }));
    await expect(nav.getByRole("searchbox", { name: "Find a measurement" })).toHaveValue("");
    await expect(nav.getByRole("status")).toHaveTextContent("3 measurements");
    await openFilters(nav);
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

    await userEvent.type(nav.getByRole("searchbox", { name: "Find a measurement" }), "heart");
    // No full-width reset above the list while something matches.
    await expect(nav.queryByRole("button", { name: "Clear search and filters" })).toBeNull();
    await userEvent.click(nav.getByRole("button", { name: "Clear filters" }));
    await expect(nav.getByRole("searchbox", { name: "Find a measurement" })).toHaveValue("heart");
    await expect(nav.getByRole("button", { name: "Recorded" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(nav.getByRole("combobox", { name: "Category" })).toHaveValue("any");
    await expect(nav.getByRole("combobox", { name: "Standard or custom" })).toHaveValue("any");
    await expect(nav.queryByRole("button", { name: "Clear filters" })).toBeNull();
  },
});

// Nothing matches: say so, and offer the way back, search and filters cleared together.
export const EmptyResult = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await showAll(nav);
    await openFilters(nav);
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Standard or custom" }),
      "Custom",
    );

    await expect(nav.getByText("No measurements match your search and filters.")).toBeVisible();
    await expect(nav.getByRole("status")).toHaveTextContent("0 measurements");
    await expect(linkNames(nav)).toEqual([]);

    await userEvent.type(nav.getByRole("searchbox", { name: "Find a measurement" }), "glass");
    await userEvent.click(nav.getByRole("button", { name: "Clear search and filters" }));
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    await expect(nav.getByRole("searchbox", { name: "Find a measurement" })).toHaveValue("");
    await expect(nav.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  },
});

// A search that only unrecorded measurements match offers to search them all.
export const NoRecordedMatch = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await userEvent.type(nav.getByRole("searchbox", { name: "Find a measurement" }), "forearm");
    await expect(nav.getByText("None of your recorded measurements match.")).toBeVisible();

    await userEvent.click(nav.getByRole("button", { name: "Search all measurements" }));
    await expect(linkNames(nav)).toEqual(["Forearm"]);
  },
});

// A user with no readings starts on All, so the list is never empty; nothing is marked as
// expected or missing.
export const NoReadings = meta.story({
  args: { recorded: [] },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await expect(nav.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    await expect(nav.getByRole("status")).toHaveTextContent(EVERY);
    await expect(nav.getByRole("link", { name: "Weight" })).toBeVisible();

    await userEvent.click(nav.getByRole("button", { name: "Recorded" }));
    await expect(nav.getByText("None of your recorded measurements match.")).toBeVisible();
  },
});

// A tracking group lists its members in the group's order, under its name, and combines with
// the other filters; without groups there is nothing to pick.
export const ByTrackingGroup = meta.story({
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await showAll(nav);
    await openFilters(nav);
    await userEvent.selectOptions(nav.getByRole("combobox", { name: "Tracking group" }), "Morning");

    await expect(linkNames(nav)).toEqual(["Resting heart rate", "Weight", "Neck"]);
    await expect(nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Morning",
    ]);
    await expect(nav.getByRole("status")).toHaveTextContent("3 measurements");

    await userEvent.click(nav.getByRole("button", { name: "Recorded" }));
    await expect(linkNames(nav)).toEqual(["Resting heart rate", "Weight"]);

    await userEvent.click(nav.getByRole("button", { name: "Clear filters" }));
    await expect(nav.getByRole("combobox", { name: "Tracking group" })).toHaveValue("any");
    await expect(nav.getByRole("status")).toHaveTextContent("3 measurements");
  },
});

// Narrow, Filters opens a sheet over the catalogue; the filters apply as they would inline.
export const FiltersInASheetWhenNarrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await openFilters(nav);
    const sheet = within(await screen.findByRole("dialog", { name: "Filters" }));
    await userEvent.selectOptions(
      sheet.getByRole("combobox", { name: "Category" }),
      "Cardiovascular",
    );
    await expect(sheet.getByText("1 measurement")).toBeVisible();
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(linkNames(nav)).toEqual(["Resting heart rate"]);
    await expect(nav.getByRole("button", { name: "Filters" })).toHaveAccessibleDescription(
      "1 filter on",
    );
  },
});

export const NoTrackingGroups = meta.story({
  args: { groups: [] },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await openFilters(nav);
    await expect(nav.getByRole("combobox", { name: "Category" })).toBeVisible();
    await expect(nav.queryByRole("combobox", { name: "Tracking group" })).toBeNull();
  },
});

// The user's own measurements follow the catalogue's under "Custom", with their names as typed; the
// origin filter keeps them alone, and search matches their own descriptions.
export const WithCustomMeasurements = meta.story({
  args: {
    custom: [
      customMeasurementOf("Glasses of water", "count", { description: "Each full glass." }),
      customMeasurementOf("Grip strength", "mass", { id: "019ca8bb-b5c0-7000-8000-00000000c058" }),
    ],
  },
  play: async ({ canvasElement }) => {
    const nav = catalogue(canvasElement);
    await showAll(nav);
    const headings = nav.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    await expect(headings.at(-1)).toBe("Custom");
    await expect(linkNames(nav).slice(-2)).toEqual(["Glasses of water", "Grip strength"]);

    await openFilters(nav);
    await userEvent.selectOptions(
      nav.getByRole("combobox", { name: "Standard or custom" }),
      "Custom",
    );
    await expect(nav.getByRole("status")).toHaveTextContent("2 measurements");
    // Custom measurements have no category to filter by.
    await expect(
      within(nav.getByRole("combobox", { name: "Category" })).queryByRole("option", {
        name: "Custom",
      }),
    ).toBeNull();

    await userEvent.type(nav.getByRole("searchbox", { name: "Find a measurement" }), "glass");
    await expect(linkNames(nav)).toEqual(["Glasses of water"]);
  },
});
