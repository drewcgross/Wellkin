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
  // On here even though it's on by default: a trail whose names are shorter than this page's
  // must still pass it (#320).
  parameters: { a11y: { config: { rules: [{ id: "link-in-text-block", enabled: true }] } } },
});

/** Each page above this one links back to it, outermost first; this page ends the trail. */
export const Default = meta.story({
  play: async ({ canvas }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail).toHaveTextContent("Sleep/Nights you recorded/Wednesday, March 4");
    await expect(canvas.getByText("Wednesday, March 4").closest("li")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(canvas.queryByRole("link", { name: "Wednesday, March 4" })).toBeNull();

    // A space's width before each "/" and 8px after it, as `" /"` draws it.
    const link = canvas.getByRole("link", { name: "Sleep" });
    const slash = link.nextElementSibling?.getBoundingClientRect();
    const next = canvas.getByRole("link", { name: "Nights you recorded" }).getBoundingClientRect();
    await expect(Math.round((slash?.left ?? 0) - link.getBoundingClientRect().right)).toBe(4);
    await expect(Math.round(next.left - (slash?.right ?? 0))).toBe(8);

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

/** What a tap at a point lands on. */
const at = (x: number, y: number) => {
  const hit = document.elementFromPoint(x, y);
  return hit instanceof HTMLElement ? hit : null;
};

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

    // Its lines sit as close as running text's, and where areas meet, each line is its own link's.
    const [training, long] = links;
    const lines = [...(long?.getClientRects() ?? [])];
    for (const [index, line] of lines.slice(1).entries()) {
      await expect(Math.round(middle(line) - middle(lines[index]))).toBe(24);
    }
    for (const link of links) {
      for (const line of link.getClientRects()) {
        await expect(line.height).toBeGreaterThanOrEqual(44);
        for (const y of [middle(line) - 11, middle(line) + 11]) {
          await expect(link).toContainElement(at(line.left + 4, y));
        }
      }
    }
    await expect(training?.getClientRects()).toHaveLength(1);
  },
});

const PHONE_320 = {
  viewport: {
    options: { phone320: { name: "Phone 320", styles: { width: "320px", height: "640px" } } },
  },
};

/**
 * A current page too long for one line at 320px: it starts its own line and wraps within it, so
 * nothing runs off the side of the page.
 */
export const LongCurrentPageAt320 = meta.story({
  args: {
    trail: [{ to: "/sleep", name: "Training" }],
    current: "Physiotherapist-recommended shoulder and upper back rebuild, weeks 5 to 8",
  },
  parameters: PHONE_320,
  globals: { viewport: { value: "phone320" } },
  play: async ({ canvas }) => {
    const trail = canvas.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.scrollWidth).toBeLessThanOrEqual(trail.clientWidth);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
    const link = canvas.getByRole("link", { name: "Training" }).getBoundingClientRect();
    const current = canvas.getByText(/^Physiotherapist/);
    await expect(current.getBoundingClientRect().top).toBeGreaterThan(link.top);
    await expect(current.getBoundingClientRect().right).toBeLessThanOrEqual(
      trail.getBoundingClientRect().right,
    );
  },
});

/**
 * A trail whose names are shorter than this page's: the links still stand apart from the text
 * around them, so axe's `link-in-text-block` passes.
 */
export const ShorterThanCurrent = meta.story({
  args: { trail: [{ to: "/sleep", name: "Sleep" }], current: "Wednesday, March 4" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Sleep" })).toBeVisible();
    await expect(canvas.getByText("Wednesday, March 4").closest("li")).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});
