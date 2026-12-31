import { expect, fn, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { FieldLook } from "../form-field/field-look.ts";
import { Select } from "./select.tsx";

const meta = preview.meta({
  title: "Core/Select",
  component: Select,
  args: {
    "aria-label": "Unit system",
    onChange: fn(),
    children: [
      <option key="metric" value="metric">
        Metric
      </option>,
      <option key="imperial" value="imperial">
        Imperial
      </option>,
    ],
  },
});

export const Default = meta.story({
  play: async ({ args, canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Unit system" });
    await userEvent.selectOptions(select, "Imperial");
    await expect(select).toHaveValue("imperial");
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
});

// WCAG 2.5.8 target size, raised to Wellkin's 44px baseline.
export const TargetSize = meta.story({
  play: async ({ canvas }) => {
    const { height } = canvas
      .getByRole("combobox", { name: "Unit system" })
      .getBoundingClientRect();
    await expect(height).toBeGreaterThanOrEqual(44);
  },
});

/** In a line of content: underlined, as wide as its longest option asks, and still 44px high. */
export const Inline = meta.story({
  args: { look: FieldLook.Inline, chars: 8 },
  play: async ({ args, canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Unit system" });
    const { width, height } = select.getBoundingClientRect();
    await expect(height).toBeGreaterThanOrEqual(44);
    await expect(width).toBeLessThan(160);
    await userEvent.selectOptions(select, "Imperial");
    await expect(select).toHaveValue("imperial");
    // The longest option isn't cut off.
    await expect(select.scrollWidth).toBeLessThanOrEqual(select.clientWidth);
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
});
