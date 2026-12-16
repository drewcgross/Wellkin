import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, providedCheckIns, trackingGroupOf } from "../../seed.ts";
import { CheckInsAndTrackingGroupsPage } from "./check-ins-and-tracking-groups-page.tsx";

const API = "/api/capabilities/modules/biometrics";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a link leads, stood in for by its path and query. */
function Elsewhere() {
  const { pathname, search } = useLocation();
  return <p>{`Opened ${pathname}${search}`}</p>;
}

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      { path: "/biometrics/check-ins", Component: CheckInsAndTrackingGroupsPage },
      { path: "/biometrics/tracking-groups", Component: CheckInsAndTrackingGroupsPage },
      { path: "*", Component: Elsewhere },
    ],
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

const api = (checkIns: unknown[], groups: unknown[]) => [
  http.post(`${API}/listMeasurements`, () => ok(measurementList())),
  http.post(`${API}/listCheckIns`, () => ok({ items: checkIns })),
  http.post(`${API}/listTrackingGroups`, () => ok({ items: groups })),
];

const SHAPE = trackingGroupOf("Shape", ["waist", "hips"]);

const meta = preview.meta({
  title: "Biometrics/Check-ins & tracking groups",
  component: RoutedPage,
  args: { path: "/biometrics/check-ins" },
});

const section = (canvas: ReturnType<typeof within>, name: string) =>
  canvas.getByRole("region", { name });

// Check-ins (what I record together) and tracking groups (what I review together) are two
// separate sections of one page, each listing its own with their measurements.
export const Both = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(providedCheckIns(), [SHAPE]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 2, name: "Groups" })).toHaveStyle({
      color: tokenTextColour("text-text-strong"),
    });
    await canvas.findByRole("heading", { level: 3, name: "Shape" });

    const checkIns = section(canvas, "Check-ins");
    await expect(within(checkIns).getByText("What I record together")).toBeVisible();
    await expect(
      within(checkIns)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Daily check-in", "Weekly check-in", "Recovery check-in"]);
    await expect(within(checkIns).getByRole("link", { name: "New check-in" })).toBeVisible();

    const groups = section(canvas, "Tracking groups");
    await expect(within(groups).getByText("What I review together")).toBeVisible();
    await expect(
      within(groups)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Shape"]);
    await expect(within(groups).getByRole("link", { name: "New tracking group" })).toBeVisible();
    // "Groups" names both together; neither one alone is ever just a "group".
    await expect(canvas.queryByText(/(^|[^g] )group\b/i)).toBeNull();

    // A tracking group's measurements open in Measurements, filtered to it.
    const view = within(groups).getByRole("link", { name: "View measurements" });
    await expect(view).toHaveAccessibleDescription("Shape");
    await userEvent.click(view);
    await expect(
      await canvas.findByText(`Opened /biometrics/measurements?trackingGroup=${SHAPE.id}`),
    ).toBeVisible();
  },
});

// Without check-ins or tracking groups, each section says how to make one.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([], []));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        "You have no check-ins. Create one to record several measurements together.",
      ),
    ).toBeVisible();
    await expect(await canvas.findByText("You have no tracking groups yet.")).toBeVisible();
    await expect(
      within(section(canvas, "Check-ins")).getByRole("link", { name: "New check-in" }),
    ).toBeVisible();
    await expect(
      within(section(canvas, "Tracking groups")).getByRole("link", { name: "New tracking group" }),
    ).toBeVisible();
  },
});

// The tracking groups' own address opens the same page.
export const FromTrackingGroups = meta.story({
  args: { path: "/biometrics/tracking-groups" },
  beforeEach: ({ msw }) => {
    msw.use(...api(providedCheckIns(), [SHAPE]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 2, name: "Groups" })).toBeVisible();
    await expect(await canvas.findByRole("heading", { level: 3, name: "Shape" })).toBeVisible();
  },
});
