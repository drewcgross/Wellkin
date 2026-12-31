import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, fn, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Tag } from "../tag/tag.tsx";
import { AddAction, AddActionLink } from "./add-action.tsx";

const add = fn();

const meta = preview.meta({
  title: "Core/Add action",
  component: AddAction,
  decorators: [withDemoText],
  args: { label: demo({ key: "demo.tags.add" }), onClick: add },
  beforeEach: () => {
    add.mockClear();
  },
});

/** The target a touch hits, whatever the action's own size. */
const TARGET = 44;

const plusOf = (button: HTMLElement) => button.querySelector("svg");

// With nothing yet, a short text action in Wellkin Green: a plus and what it adds.
export const Labelled = meta.story({
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Add a tag" });
    await expect(button).toHaveTextContent("Add a tag");
    await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(TARGET);
    await expect(canvas.queryByRole("tooltip", { hidden: true })).toBeNull();
    await userEvent.click(button);
    await expect(add).toHaveBeenCalledOnce();
  },
});

// Beside items already there, the plus alone, named for what it adds, with that name as a tooltip
// on hover and on keyboard focus (hidden from assistive technology, which reads the name). Escape
// puts the tooltip away without moving focus.
export const IconOnly = meta.story({
  render: (args) => (
    <div className="flex items-center gap-2">
      <Tag>Home</Tag>
      <AddAction {...args} />
    </div>
  ),
  args: { iconOnly: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Add a tag" });
    await expect(button).toHaveTextContent("");
    const target = button.getBoundingClientRect();
    await expect(target.width).toBeGreaterThanOrEqual(TARGET);
    await expect(target.height).toBeGreaterThanOrEqual(TARGET);
    await expect(canvas.getByRole("tooltip", { hidden: true })).not.toBeVisible();

    await userEvent.hover(button);
    await expect(canvas.getByRole("tooltip", { hidden: true })).toHaveTextContent("Add a tag");
    await userEvent.unhover(button);
    await expect(canvas.getByRole("tooltip", { hidden: true })).not.toBeVisible();

    await userEvent.tab();
    await expect(button).toHaveFocus();
    await expect(canvas.getByRole("tooltip", { hidden: true })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(button).toHaveFocus();
    await expect(canvas.getByRole("tooltip", { hidden: true })).not.toBeVisible();
  },
});

// At the window's edge the tooltip shows whole, moved along rather than cut off.
export const AtTheEdge = meta.story({
  render: (args) => (
    <div className="flex justify-end">
      <AddAction {...args} />
    </div>
  ),
  args: { iconOnly: true },
  parameters: { layout: "fullscreen" },
  play: async ({ canvas }) => {
    await userEvent.hover(canvas.getByRole("button", { name: "Add a tag" }));
    const tooltip = canvas.getByRole("tooltip", { hidden: true });
    await expect(tooltip).toBeVisible();
    await expect(tooltip.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
  },
});

// Both forms draw the same plus, the same size and weight, in the same action colour.
export const SamePlus = meta.story({
  render: (args) => (
    <div className="flex items-center gap-6">
      <AddAction {...args} />
      <AddAction {...args} iconOnly />
    </div>
  ),
  play: async ({ canvas }) => {
    const [labelled, iconOnly] = canvas.getAllByRole("button", { name: "Add a tag" });
    if (!labelled || !iconOnly) throw new Error("Two actions expected");
    const [a, b] = [plusOf(labelled), plusOf(iconOnly)];
    if (!a || !b) throw new Error("Each action draws a plus");
    await expect(b.outerHTML).toBe(a.outerHTML);
    await expect(getComputedStyle(b).color).toBe(getComputedStyle(a).color);
    await expect(getComputedStyle(iconOnly).color).toBe(getComputedStyle(labelled).color);
  },
});

/** Where an add link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function Routed({ children }: { children: ReactNode }) {
  const router = createMemoryRouter(
    [
      { path: "/", element: children },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/"] },
  );
  return <RouterProvider router={router} />;
}

// An add that goes somewhere to do it, as "+ Add a description" opens the editor, is a link drawn
// as the action: the same plus, text, colour and target, reading as a link.
export const AsALink = meta.story({
  render: (args) => (
    <Routed>
      <div className="flex items-center gap-6">
        <AddAction {...args} />
        <AddActionLink label={args.label} to="/edit" />
      </div>
    </Routed>
  ),
  play: async ({ canvas }) => {
    const button = await canvas.findByRole("button", { name: "Add a tag" });
    const link = canvas.getByRole("link", { name: "Add a tag" });
    const [a, b] = [plusOf(button), plusOf(link)];
    if (!a || !b) throw new Error("Each action draws a plus");
    await expect(b.outerHTML).toBe(a.outerHTML);
    for (const property of ["color", "fontSize", "fontWeight", "minHeight", "gap"] as const) {
      await expect(getComputedStyle(link)[property]).toBe(getComputedStyle(button)[property]);
    }
    await userEvent.click(link);
    await expect(await canvas.findByText("Opened /edit")).toBeVisible();
  },
});
