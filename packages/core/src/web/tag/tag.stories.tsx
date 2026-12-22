import { expect, fn, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { Tag } from "./tag.tsx";

const remove = fn();

const meta = preview.meta({
  title: "Core/Tag",
  component: Tag,
  decorators: [withDemoText],
  args: { children: "Home" },
  beforeEach: () => {
    remove.mockClear();
  },
});

/** The target a touch hits, whatever the tag's own size. */
const TARGET = 44;

// A name and nothing else, as small as the text beside it.
export const ReadOnly = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Home")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

// The tag stays compact, about a line of text high, while its remove button keeps the full touch
// target and names what it takes off.
export const Removable = meta.story({
  args: {
    remove: {
      label: demo({ key: "demo.tags.remove", values: { name: "Home" } }),
      onRemove: remove,
    },
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Remove Home from your tags" });
    const target = button.getBoundingClientRect();
    await expect(target.width).toBeGreaterThanOrEqual(TARGET);
    await expect(target.height).toBeGreaterThanOrEqual(TARGET);
    const tag = canvas.getByText("Home").closest("[data-tag]");
    await expect(tag?.getBoundingClientRect().height).toBeLessThanOrEqual(28);
    await userEvent.click(button);
    await expect(remove).toHaveBeenCalledOnce();
  },
});

// While a change saves, removing again does nothing, and says so to assistive technology.
export const RemoveUnavailable = meta.story({
  args: {
    remove: {
      label: demo({ key: "demo.tags.remove", values: { name: "Home" } }),
      onRemove: remove,
      unavailable: true,
    },
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Remove Home from your tags" });
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button);
    await expect(remove).not.toHaveBeenCalled();
  },
});

// Several tags wrap as a row, close together, without their targets overlapping another tag's.
export const Several = meta.story({
  render: () => (
    <ul className="flex max-w-xs flex-wrap gap-x-2 gap-y-1">
      {["Home", "Warm-up", "Before work", "Garage", "Travel"].map((name) => (
        <li key={name}>
          <Tag
            remove={{
              label: demo({ key: "demo.tags.remove", values: { name } }),
              onRemove: remove,
            }}
          >
            {name}
          </Tag>
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button", { name: /from your tags$/ })).toHaveLength(5);
  },
});
