import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Breadcrumb } from "./breadcrumb.tsx";

function NightPage() {
  return (
    <Breadcrumb
      label={demo({ key: "demo.breadcrumb" })}
      trail={[
        { to: "/sleep", name: "Sleep" },
        { to: "/sleep/nights", name: "Nights you recorded" },
      ]}
      current="Wednesday, March 4"
    />
  );
}

/** `width`: the room the page gives the trail. */
function Routed({ width }: { width?: number }) {
  const router = createMemoryRouter(
    [
      { path: "/sleep/nights/:night", element: <NightPage /> },
      { path: "/sleep/nights", element: <h1>Nights you recorded</h1> },
      { path: "/sleep", element: <h1>Sleep</h1> },
    ],
    { initialEntries: ["/sleep/nights/wednesday"] },
  );
  return (
    <div style={{ width }}>
      <RouterProvider router={router} />
    </div>
  );
}

const meta = preview.meta({
  title: "Core/Breadcrumb",
  component: Routed,
  decorators: [withDemoText],
});

/** Each page above this one links back to it, outermost first; this page ends the trail. */
export const Default = meta.story({
  play: async ({ canvas }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail).toHaveTextContent("Sleep/Nights you recorded/Wednesday, March 4");
    await expect(canvas.getByText("Wednesday, March 4")).toHaveAttribute("aria-current", "page");
    await expect(canvas.queryByRole("link", { name: "Wednesday, March 4" })).toBeNull();

    await userEvent.click(canvas.getByRole("link", { name: "Nights you recorded" }));
    await expect(
      canvas.getByRole("heading", { level: 1, name: "Nights you recorded" }),
    ).toBeVisible();
  },
});

/** Narrow: the trail wraps rather than hiding a step, and nothing runs off the side. */
export const Narrow = meta.story({
  args: { width: 200 },
  play: async ({ canvas }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.scrollWidth).toBeLessThanOrEqual(trail.clientWidth);
    const first = canvas.getByRole("link", { name: "Sleep" }).getBoundingClientRect();
    const current = canvas.getByText("Wednesday, March 4").getBoundingClientRect();
    await expect(current.top).toBeGreaterThan(first.bottom - 1);
  },
});
