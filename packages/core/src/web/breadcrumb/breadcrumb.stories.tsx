import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Breadcrumb, type Crumb } from "./breadcrumb.tsx";

const NIGHTS = [
  { to: "/sleep", name: "Sleep" },
  { to: "/sleep/nights", name: "Nights you recorded" },
] as const;

/** `width`: the room the page gives the trail. `trail` and `current`: the night's by default. */
function Routed({
  width,
  trail = NIGHTS,
  current = "Wednesday, March 4",
}: {
  width?: number;
  trail?: readonly [Crumb, ...Crumb[]];
  current?: string;
}) {
  const router = createMemoryRouter(
    [
      {
        path: "/sleep/nights/:night",
        element: (
          <Breadcrumb label={demo({ key: "demo.breadcrumb" })} trail={trail} current={current} />
        ),
      },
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
    await expect(current.top).toBeGreaterThan(first.top);
  },
});

/** The middle of a box, or -1 without one. */
const middle = (box: DOMRect | undefined) => (box ? (box.top + box.bottom) / 2 : -1);

const LONG_TRAIL = [
  { to: "/sleep", name: "Training" },
  {
    to: "/sleep/nights",
    name: "Physiotherapist-recommended shoulder and upper back rebuild, weeks 5 to 8",
  },
] as const;

/**
 * A long trail on a 390px phone: a long name wraps within its line, each "/" ends the line of the
 * name before it (no line starts with one), and this page's name never breaks.
 */
export const LongNamesOnPhone = meta.story({
  args: { trail: LONG_TRAIL, current: "Edit routine" },
  parameters: {
    viewport: {
      options: { phone390: { name: "Phone 390", styles: { width: "390px", height: "844px" } } },
    },
  },
  globals: { viewport: { value: "phone390" } },
  play: async ({ canvas }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.scrollWidth).toBeLessThanOrEqual(trail.clientWidth);
    const links = canvas.getAllByRole("link");
    // The long name wraps onto more than one line.
    await expect(links.at(-1)?.getClientRects().length).toBeGreaterThan(1);
    for (const link of links) {
      const separator = link.nextElementSibling?.getBoundingClientRect();
      const lastLine = [...link.getClientRects()].at(-1);
      // On the same line as the end of the name before it.
      await expect(Math.abs(middle(separator) - middle(lastLine))).toBeLessThan(2);
    }
    await expect(canvas.getByText("Edit routine").getClientRects()).toHaveLength(1);
  },
});
