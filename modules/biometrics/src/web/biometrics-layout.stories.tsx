import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { BiometricsLayout } from "./biometrics-layout.tsx";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** The page under the tabs, stood in for by its path. */
function Page() {
  return <p>{`Showing ${useLocation().pathname}`}</p>;
}

function Routed({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics",
        Component: BiometricsLayout,
        children: [
          { path: "*", Component: Page },
          { index: true, Component: Page },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  return (
    <TextProvider render={renderText}>
      <RouterProvider router={router} />
    </TextProvider>
  );
}

const meta = preview.meta({
  title: "Biometrics/Layout",
  component: Routed,
  args: { path: "/biometrics" },
});

const tabBar = (canvas: {
  getByRole: (role: "navigation", options: { name: string }) => HTMLElement;
}) => within(canvas.getByRole("navigation", { name: "Biometrics" }));

const currentTab = (tabs: ReturnType<typeof tabBar>) =>
  tabs
    .getAllByRole("link")
    .filter((link) => link.hasAttribute("aria-current"))
    .map((link) => link.textContent);

// The module's name leads as the h1 with Record beside it, which opens the recording sheet over the
// current page; the tabs follow below, in order, with Overview current at /biometrics.
export const OnOverview = meta.story({
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1, name: "Biometrics" });
    const tabs = tabBar(canvas);
    await expect(title.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      canvas.getByRole("navigation", { name: "Biometrics" }).getBoundingClientRect().top,
    );
    await expect(tabs.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Overview",
      "Measures",
      "Recordings",
      "Check-ins & tracking groups",
    ]);
    await expect(currentTab(tabs)).toEqual(["Overview"]);
    await expect(canvas.getByRole("link", { name: "Record" })).toHaveAttribute(
      "href",
      "/biometrics?record=",
    );
  },
});

// Every page under a tab keeps it current, editors included.
export const OnCustomMeasureEdit = meta.story({
  args: { path: "/biometrics/measures/my-energy/edit" },
  play: async ({ canvas }) => {
    await expect(currentTab(tabBar(canvas))).toEqual(["Measures"]);
    await expect(canvas.getByRole("link", { name: "Record" })).toBeVisible();
  },
});

// Check-ins and tracking groups share one tab.
export const OnTrackingGroups = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  play: async ({ canvas }) => {
    await expect(currentTab(tabBar(canvas))).toEqual(["Check-ins & tracking groups"]);
  },
});

export const OnCheckIns = meta.story({
  args: { path: "/biometrics/check-ins/daily/edit" },
  play: async ({ canvas }) => {
    await expect(currentTab(tabBar(canvas))).toEqual(["Check-ins & tracking groups"]);
  },
});

// Each tab opens its page and becomes current.
export const SwitchingTabs = meta.story({
  play: async ({ canvas }) => {
    const tabs = tabBar(canvas);
    const routes = {
      Measures: "/biometrics/measures",
      Recordings: "/biometrics/recordings",
      "Check-ins & tracking groups": "/biometrics/check-ins",
      Overview: "/biometrics",
    };
    for (const [name, path] of Object.entries(routes)) {
      await userEvent.click(tabs.getByRole("link", { name }));
      await expect(await canvas.findByText(`Showing ${path}`)).toBeVisible();
      await expect(currentTab(tabs)).toEqual([name]);
    }
  },
});

// On a phone Record stays in reach beside the title and the tabs get the full width below.
export const Narrow = meta.story({
  decorators: [
    (Story) => (
      <div data-testid="phone" style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const phone = canvas.getByTestId("phone").getBoundingClientRect();
    const record = canvas.getByRole("link", { name: "Record" }).getBoundingClientRect();
    await expect(record.right).toBeLessThanOrEqual(phone.right);
    await expect(record.top).toBeLessThan(phone.top + 60);
    const tabs = canvas.getByRole("navigation", { name: "Biometrics" }).getBoundingClientRect();
    await expect(tabs.top).toBeGreaterThanOrEqual(record.bottom);
    await expect(tabs.width).toBeGreaterThanOrEqual(phone.width - 1);
  },
});
