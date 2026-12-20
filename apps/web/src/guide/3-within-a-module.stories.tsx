// UI_COMPOSITION.md section 3, within a module, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { measurementHandlers } from "./biometrics.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/3 App frame and navigation/Within a module",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/measurements" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...measurementHandlers(), ...frameHandlers());
  },
});

/** Biometrics' header on its Measurements tab: the module's h1, Record and the tab bar. */
async function moduleHeader(canvas: ReturnType<typeof within>) {
  await canvas.findByRole(
    "heading",
    { level: 2, name: "Measurements" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  const heading = canvas.getByRole("heading", { level: 1, name: "Biometrics" });
  return {
    heading,
    record: canvas.getByRole("link", { name: "Record" }),
    tabs: canvas.getByRole("navigation", { name: "Biometrics" }),
  };
}

const top = (element: HTMLElement) => element.getBoundingClientRect().top;

/**
 * Biometrics on its Measurements tab: the module's name is the page heading, Record beside it as
 * on every tab, and the tabs under it with Measurements current. On a narrow screen Record wraps
 * under the name, still above the tabs.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const { heading, record, tabs } = await moduleHeader(canvas);
    await expect(
      within(tabs)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Overview", "Measurements", "History", "Groups"]);
    await expect(within(tabs).getByRole("link", { name: "Measurements" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(top(tabs)).toBeGreaterThan(top(heading));
    await expect(top(tabs)).toBeGreaterThan(top(record));
  },
});

/**
 * Avoid: the tabs above the module's name. The page no longer starts with where Ada is, and the
 * tab bar sits against the banner, where it reads as more of the app's own navigation. The header
 * is the app's own with its tab bar moved to the top.
 */
export const AvoidTabsAboveHeading = meta.story({
  play: async ({ canvas }) => {
    const { heading, tabs } = await moduleHeader(canvas);
    const header = heading.closest("header");
    const bar = [...(header?.children ?? [])].find((part) => part.contains(tabs));
    if (header === null || bar === undefined) throw new Error("The tabs are in the module header");
    header.prepend(bar);
    await expect(top(tabs)).toBeLessThan(top(heading));
  },
});
