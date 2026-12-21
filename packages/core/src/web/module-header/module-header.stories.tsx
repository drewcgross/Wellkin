import { createMemoryRouter, RouterProvider } from "react-router";
import { expect } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "../button/button.tsx";
import { FocusedTask } from "../focused-task/focused-task.tsx";
import { FocusedTaskProvider } from "../focused-task/focused-task-context.tsx";
import type { ModuleTab } from "../module-tabs/module-tabs.tsx";
import { ModuleHeader } from "./module-header.tsx";
import { withLeaveGuards } from "../../../../../.storybook/leave-guards.tsx";

const TABS: readonly ModuleTab[] = [
  { to: "/sleep", label: demo({ key: "demo.tabs.overview" }), end: true },
  { to: "/sleep/nights", label: demo({ key: "demo.tabs.nights" }) },
  { to: "/sleep/naps", label: demo({ key: "demo.tabs.napsAndDreams" }) },
  { to: "/sleep/bedtimes", label: demo({ key: "demo.tabs.bedtimes" }) },
];

/** A focused task under the header, as a module's editor page renders inside its layout. */
function NewNight() {
  return (
    <FocusedTask
      heading={demo({ key: "demo.newNight" })}
      back={{ to: "/sleep/nights", label: demo({ key: "demo.tabs.nights" }) }}
      dirty={false}
      saving={false}
      submitLabel={demo({ key: "demo.saveNight" })}
      onSubmit={() => {}}
    >
      {null}
    </FocusedTask>
  );
}

function Routed({ width, focusedTask = false }: { width?: number; focusedTask?: boolean }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      {
        path: "*",
        element: (
          <div style={width === undefined ? undefined : { width }}>
            <ModuleHeader
              title={demo({ key: "demo.tabs" })}
              tabs={TABS}
              action={<Button>Record</Button>}
            />
            {focusedTask && <NewNight />}
          </div>
        ),
      },
    ]),
    { initialEntries: ["/sleep"] },
  );
  return (
    <FocusedTaskProvider>
      <RouterProvider router={router} />
    </FocusedTaskProvider>
  );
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

// While a focused task shows, the action and tabs leave so nothing competes with it; the module's
// name stays as the h1 and the task's way back leads out.
export const DuringAFocusedTask = meta.story({
  args: { focusedTask: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 1, name: "Sleep" })).toBeVisible();
    await expect(canvas.getByRole("heading", { level: 2, name: "New night" })).toBeVisible();
    await expect(canvas.queryByRole("navigation", { name: "Sleep" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Record" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Nights" })).toBeVisible();
  },
});
