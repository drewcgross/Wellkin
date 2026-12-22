import { expect, fn, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Tag } from "../tag/tag.tsx";
import { AddAction } from "./add-action.tsx";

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
