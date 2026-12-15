import { createMemoryRouter, RouterProvider } from "react-router";
import { expect } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import type { ModuleTab } from "../module-tabs/module-tabs.tsx";
import { ModuleHeader } from "./module-header.tsx";

const TABS: readonly ModuleTab[] = [
  { to: "/sleep", label: demo({ key: "demo.tabs.overview" }), end: true },
  { to: "/sleep/nights", label: demo({ key: "demo.tabs.nights" }) },
  { to: "/sleep/naps", label: demo({ key: "demo.tabs.napsAndDreams" }) },
  { to: "/sleep/bedtimes", label: demo({ key: "demo.tabs.bedtimes" }) },
];

function Routed({ width }: { width?: number }) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <div style={width === undefined ? undefined : { width }}>
            <ModuleHeader
              title={demo({ key: "demo.tabs" })}
              tabs={TABS}
              action={<Button>Record</Button>}
            />
          </div>
        ),
      },
    ],
    { initialEntries: ["/sleep"] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "Core/ModuleHeader",
  component: Routed,
  decorators: [withDemoText],
});

// The module's name leads the page as its h1, above the tabs, with the action on the same line.
export const Desktop = meta.story({
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1, name: "Sleep" });
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    const action = canvas.getByRole("button", { name: "Record" });
    await expect(title).toHaveStyle({ fontWeight: "700", color: "rgb(22, 59, 56)" });
    await expect(title.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      nav.getBoundingClientRect().top,
    );
    await expect(
      Math.abs(action.getBoundingClientRect().top - title.getBoundingClientRect().top),
    ).toBeLessThan(title.getBoundingClientRect().height);
  },
});

// On a phone the tabs get the full width rather than sharing a row with the action.
export const Phone = meta.story({
  args: { width: 320 },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Sleep" });
    await expect(nav.getBoundingClientRect().width).toBeGreaterThanOrEqual(319);
  },
});
