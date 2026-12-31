import { createMemoryRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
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

/** How far the current tab starts and ends inside the row; both are positive while it is in view. */
function currentTabInset(list: HTMLElement): { left: number; right: number } {
  const link = within(list)
    .getAllByRole("link")
    .find((candidate) => candidate.hasAttribute("aria-current"));
  if (!link) throw new Error("No tab is current");
  const row = list.getBoundingClientRect();
  const tab = (link.closest("li") ?? link).getBoundingClientRect();
  return { left: tab.left - row.left, right: row.right - tab.right };
}

const expectCurrentTabInView = (list: HTMLElement) =>
  waitFor(async () => {
    const { left, right } = currentTabInset(list);
    // Part of the tab before still shows, so the row reads as one that scrolls.
    await expect(left).toBeGreaterThan(20);
    await expect(right).toBeGreaterThanOrEqual(-1);
  });

// On a phone a page on a later tab opens with that tab in view, and only the row scrolls.
export const LaterTabOnAPhone = meta.story({
  name: "Later tab on a phone",
  args: { path: "/sleep/naps", width: 262 },
  play: async ({ canvas, canvasElement }) => {
    const list = within(canvas.getByRole("navigation", { name: "Sleep" })).getByRole("list");
    await expectCurrentTabInView(list);
    await expect(list.scrollLeft).toBeGreaterThan(0);
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBe(page.clientWidth);
  },
});

// The tabs change width when the font arrives, which moves the current one: it comes back into view.
export const TabsChangeWidth = meta.story({
  args: { path: "/sleep/naps", width: 262 },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    const list = within(nav).getByRole("list");
    await expectCurrentTabInView(list);
    const before = list.scrollLeft;
    // Wider letters stand in for the font.
    nav.style.letterSpacing = "2px";
    await waitFor(() => expect(list.scrollLeft).toBeGreaterThan(before));
    await expectCurrentTabInView(list);
  },
});

/** The app frame's content area at a window `width`: beside the rail, its content capped. */
function InFrame({ width }: { width: number }) {
  return (
    <div data-testid="content-area" className="overflow-y-auto" style={{ width: width - 96 }}>
      <div className="max-w-360 p-8">
        <Routed path="/sleep" />
      </div>
    </div>
  );
}

/** How far the rule is painted past the tabs' own right edge. Paint alone: no element is there. */
const rulePast = (nav: HTMLElement) => {
  const { borderImageSource, borderImageOutset } = getComputedStyle(nav, "::after");
  return borderImageSource === "none"
    ? 0
    : Number.parseFloat(borderImageOutset.split(" ")[1] ?? "");
};

// Past the frame's cap the rule runs on to the content area's edge, which clips it.
export const RuleAtWideScreens = meta.story({
  name: "Rule at wide screens",
  render: () => <InFrame width={1920} />,
  play: async ({ canvas }) => {
    const area = canvas.getByTestId("content-area");
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    const toEdge = area.getBoundingClientRect().right - nav.getBoundingClientRect().right;
    await expect(toEdge).toBeGreaterThan(400);
    await expect(rulePast(nav)).toBeGreaterThanOrEqual(toEdge);
    await expect(area.scrollWidth).toBe(area.clientWidth);
  },
});

// Up to the cap the rule ends with the content.
export const RuleAtDesktop = meta.story({
  name: "Rule at 1440",
  render: () => <InFrame width={1440} />,
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    await expect(getComputedStyle(nav, "::after").borderBottomWidth).toBe("1px");
    await expect(rulePast(nav)).toBe(0);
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
