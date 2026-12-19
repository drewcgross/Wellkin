import { createMemoryRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { type ModuleTab, ModuleTabs } from "./module-tabs.tsx";

const TABS: readonly ModuleTab[] = [
  { to: "/sleep", label: demo({ key: "demo.tabs.overview" }), end: true },
  { to: "/sleep/nights", label: demo({ key: "demo.tabs.nights" }) },
  { to: "/sleep/naps", label: demo({ key: "demo.tabs.napsAndDreams" }), also: ["/sleep/dreams"] },
  { to: "/sleep/bedtimes", label: demo({ key: "demo.tabs.bedtimes" }) },
];

/** The page under the tabs, stood in for by its path. */
function Page() {
  return <p>{`Showing ${useLocation().pathname}`}</p>;
}

function Routed({ path, width }: { path: string; width?: number }) {
  const router = createMemoryRouter(
    [
      {
        path: "/sleep",
        element: (
          <div style={width === undefined ? undefined : { width }}>
            <ModuleTabs label={demo({ key: "demo.tabs" })} tabs={TABS} />
            <Outlet />
          </div>
        ),
        children: [
          { path: "*", Component: Page },
          { index: true, Component: Page },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/ModuleTabs",
  component: Routed,
  decorators: [withDemoText],
  args: { path: "/sleep" },
});

// The current tab is marked for assistive technology, and by weight and a bar, not colour alone.
export const ActiveTab = meta.story({
  args: { path: "/sleep/nights/2026-03-01" },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    const nights = within(nav).getByRole("link", { name: "Nights" });
    await expect(nights).toHaveAttribute("aria-current", "page");
    await expect(nights).toHaveStyle({ fontWeight: "700" });
    // The bar runs under the whole tab, its count included.
    const nightsTab = nights.closest("li") ?? nights;
    await expect(nightsTab).toHaveStyle({ borderBottomStyle: "solid" });
    await expect(Number.parseFloat(getComputedStyle(nightsTab).borderBottomWidth)).toBeGreaterThan(
      1,
    );

    const overview = within(nav).getByRole("link", { name: "Overview" });
    await expect(overview).not.toHaveAttribute("aria-current");
    await expect(overview).toHaveStyle({ fontWeight: "400" });
    await expect(getComputedStyle(overview.closest("li") ?? overview).borderBottomColor).toBe(
      "rgba(0, 0, 0, 0)",
    );
  },
});

// Overview is current only on the module's own path, not on every page below it.
export const OverviewOnlyAtItsPath = meta.story({
  args: { path: "/sleep" },
  play: async ({ canvas }) => {
    const current = canvas.getAllByRole("link").filter((link) => link.hasAttribute("aria-current"));
    await expect(current.map((link) => link.textContent)).toEqual(["Overview"]);
  },
});

// A tab can stand for more than one route.
export const TabCoveringSeveralRoutes = meta.story({
  args: { path: "/sleep/dreams/new" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Naps & dreams" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});

// Tabs are links: Tab reaches each in order with the theme's focus ring, Enter opens it.
export const Keyboard = meta.story({
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Overview" })).toHaveFocus();
    await userEvent.tab();
    const nights = canvas.getByRole("link", { name: "Nights" });
    await expect(nights).toHaveFocus();
    await expect(nights).toHaveStyle({ outlineStyle: "solid", outlineWidth: "2px" });
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByText("Showing /sleep/nights")).toBeVisible();
    await expect(nights).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("link", { name: "Overview" })).not.toHaveAttribute(
      "aria-current",
    );
  },
});

// On a phone the tabs keep their labels on one line and scroll sideways rather than wrap or clip;
// tabbing to one scrolls it into view.
export const NarrowViewport = meta.story({
  args: { path: "/sleep", width: 320 },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    const list = within(nav).getByRole("list");
    await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    await expect(list).toHaveStyle({ overflowX: "auto" });

    const last = within(nav).getByRole("link", { name: "Bedtimes and wake-up times" });
    await expect(last.getBoundingClientRect().height).toBeLessThan(60);
    for (const _ of TABS) await userEvent.tab();
    await expect(last).toHaveFocus();
    const box = list.getBoundingClientRect();
    const { left, right } = last.getBoundingClientRect();
    await expect(left).toBeGreaterThanOrEqual(box.left);
    await expect(right).toBeLessThanOrEqual(box.right);
  },
});

// Wellkin's 44px target baseline.
export const TargetSize = meta.story({
  play: async ({ canvas }) => {
    for (const link of canvas.getAllByRole("link")) {
      await expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
  },
});

const COUNTED: readonly ModuleTab[] = [
  { to: "/sleep", label: demo({ key: "demo.tabs.overview" }), end: true },
  { to: "/sleep/nights", label: demo({ key: "demo.tabs.nights" }), count: 12 },
  { to: "/sleep/naps", label: demo({ key: "demo.tabs.napsAndDreams" }) },
];

function Counted({ current }: { current?: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: <ModuleTabs label={demo({ key: "demo.tabs" })} tabs={COUNTED} current={current} />,
      },
    ],
    { initialEntries: ["/sleep/naps"] },
  );
  return <RouterProvider router={router} />;
}

// A count sits beside its tab's link, out of the label, and describes it; a tab without one has
// none.
export const WithCount = meta.story({
  render: () => <Counted />,
  play: async ({ canvas }) => {
    const nights = canvas.getByRole("link", { name: "Nights" });
    await expect(nights).toHaveAccessibleDescription("12");
    await expect(canvas.getByText("12")).toBeVisible();
    const naps = canvas.getByRole("link", { name: "Naps & dreams" });
    await expect(naps).toHaveAttribute("aria-current", "page");
    await expect(naps).not.toHaveAccessibleDescription();
  },
});

// Told which tab is current, the tabs mark it whatever the address says.
export const CurrentGiven = meta.story({
  render: () => <Counted current="/sleep/nights" />,
  play: async ({ canvas }) => {
    const current = canvas.getAllByRole("link").filter((link) => link.hasAttribute("aria-current"));
    await expect(current.map((link) => link.getAttribute("href"))).toEqual(["/sleep/nights"]);
  },
});
