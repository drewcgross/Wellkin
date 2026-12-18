import { expect, fn, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { Button } from "./button.tsx";

// The pattern every component's stories follow: meta from `preview`, one story per meaningful
// state, and play functions that assert what a user perceives through role and label queries.
const meta = preview.meta({
  title: "Core/Button",
  component: Button,
  args: { children: "Save", onClick: fn() },
});

export const Primary = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
});

export const Secondary = meta.story({
  args: { variant: "secondary", children: "Cancel" },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
});

export const Link = meta.story({
  args: { variant: "link", children: "Change" },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Change" });
    // Text, not a box: Wellkin Green and semibold, marked by weight as well as colour.
    await expect(button).toHaveStyle({ color: "rgb(36, 122, 101)", fontWeight: "600" });
    await expect(button).toHaveStyle({ borderTopWidth: "0px" });
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
});

// Disabled shows without hovering: a grey fill and muted text in place of Wellkin Green, for
// each variant, and hovering changes nothing.
export const Disabled = meta.story({
  args: { disabled: true },
  render: (args) => (
    <div className="flex gap-3">
      <Button {...args} />
      <Button {...args} variant="secondary">
        Cancel
      </Button>
      <Button {...args} variant="link">
        Change
      </Button>
    </div>
  ),
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save" });
    await expect(button).toBeDisabled();
    const muted = { color: "rgb(96, 115, 111)" };
    const grey = { backgroundColor: "rgb(227, 232, 228)" };
    await expect(button).toHaveStyle({ ...grey, ...muted });
    await expect(canvas.getByRole("button", { name: "Cancel" })).toHaveStyle({ ...grey, ...muted });
    await expect(canvas.getByRole("button", { name: "Change" })).toHaveStyle(muted);
    await userEvent.hover(button);
    await expect(button).toHaveStyle(grey);
    await userEvent.click(button, { pointerEventsCheck: 0 });
    await expect(args.onClick).not.toHaveBeenCalled();
  },
});

export const Focused = meta.story({
  play: async ({ canvas }) => {
    await userEvent.tab();
    const button = canvas.getByRole("button", { name: "Save" });
    await expect(button).toHaveFocus();
    // The one global :focus-visible ring from the theme: 2px outline, 2px offset.
    await expect(button).toHaveStyle({
      outlineStyle: "solid",
      outlineWidth: "2px",
      outlineOffset: "2px",
    });
  },
});

// WCAG 2.5.8 target size, raised to Wellkin's 44px baseline (spec #21) even for short labels.
export const TargetSize = meta.story({
  args: { children: "OK" },
  play: async ({ canvas }) => {
    const { width, height } = canvas.getByRole("button", { name: "OK" }).getBoundingClientRect();
    await expect(height).toBeGreaterThanOrEqual(44);
    await expect(width).toBeGreaterThanOrEqual(44);
  },
});
