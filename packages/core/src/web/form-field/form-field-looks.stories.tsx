import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FieldLook } from "./field-look.ts";
import { FormField } from "./form-field.tsx";

const meta = preview.meta({
  title: "Core/FormField/Looks",
  component: FormField,
  decorators: [withDemoText],
  args: {
    name: "load",
    label: demo({ key: "demo.sets.load" }),
    unit: "kg",
    unitPosition: "outside",
    chars: 3,
    defaultValue: "40",
    inputMode: "decimal",
    placeholder: "–",
  },
});

const px = (value: string) => Number.parseFloat(value);

/** The width of `chars` characters of the field's own font. */
function charsWidth(input: HTMLElement, chars: number): number {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;width:${chars}ch;font:inherit;font-variant-numeric:tabular-nums`;
  input.parentElement?.append(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}

// In a table cell the column heading shows the label, so the field hides it and reads it aloud,
// with the unit shown after the box: "Load (kg)".
export const Table = meta.story({
  args: { look: FieldLook.Table, labelHidden: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load (kg)" });
    const label = canvas.getByText("Load").closest("label");
    await expect(label?.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    const style = getComputedStyle(input);
    await expect(style.borderTopWidth).toBe("0px");
    await expect(style.borderBottomWidth).toBe("1px");
    await expect(style.fontVariantNumeric).toBe("tabular-nums");
    const box = input.getBoundingClientRect();
    await expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(Math.round(box.width)).toBe(Math.round(charsWidth(input, 3) + 14));

    const unit = canvas.getByText("kg");
    await expect(unit).toHaveAttribute("aria-hidden", "true");
    await expect(Math.round(unit.getBoundingClientRect().left - box.right)).toBe(6);

    await userEvent.tab();
    await expect(input).toHaveFocus();
    const focused = getComputedStyle(input);
    await expect(focused.borderBottomWidth).toBe("2px");
    await expect(focused.outlineStyle).toBe("none");
    await expect(focused.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
});

// Set into a line of content, with its label shown; underlined like a table cell.
export const Inline = meta.story({
  args: { look: FieldLook.Inline, unit: undefined, label: demo({ key: "demo.sets.reps" }) },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Reps" });
    await expect(canvas.getByText("Reps")).toBeVisible();
    await expect(getComputedStyle(input).borderBottomWidth).toBe("1px");
    await expect(getComputedStyle(input).borderTopLeftRadius).toBe("0px");
  },
});

// Where the label already names the unit, it isn't read twice: "Reps", not "Reps (reps)".
export const UnitNotInLabel = meta.story({
  args: {
    look: FieldLook.Table,
    labelHidden: true,
    label: demo({ key: "demo.sets.reps" }),
    unit: "reps",
    unitInLabel: false,
    chars: 2,
    defaultValue: "8",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Reps" })).toBeInTheDocument();
    await expect(canvas.getByText("reps")).toHaveAttribute("aria-hidden", "true");
  },
});

// Outlined, sized to its longest value, with the unit outside the box.
export const OutlinedByContent = meta.story({
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load (kg)" });
    await expect(canvas.getByText("Load")).toBeVisible();
    const box = input.getBoundingClientRect();
    await expect(Math.round(box.width)).toBe(Math.round(charsWidth(input, 3) + 24));
    await expect(getComputedStyle(input).paddingLeft).toBe("10px");
    await expect(canvas.getByText("kg").getBoundingClientRect().left).toBeGreaterThan(box.right);
  },
});

// No unit shown, where the label names it.
export const UnitNone = meta.story({
  args: { unitPosition: "none" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Load" })).toHaveValue("40");
    await expect(canvas.queryByText("kg")).toBeNull();
  },
});

// Missing is a warning in amber, never an error: the field isn't invalid.
export const Missing = meta.story({
  args: {
    look: FieldLook.Inline,
    unit: undefined,
    chars: undefined,
    defaultValue: "",
    label: demo({ key: "demo.step.instruction" }),
    missing: demo({ key: "demo.step.writeInstruction" }),
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(input).not.toBeInvalid();
    await expect(input).toHaveAttribute("data-missing", "true");
    await expect(input).toHaveAccessibleDescription("Write the instruction, or remove this step.");
    await expect(px(getComputedStyle(input).borderBottomWidth)).toBe(2);
    const message = canvas.getByText("Write the instruction, or remove this step.");
    await expect(message.closest("p")?.querySelector("svg")).not.toBeNull();
    await expect(getComputedStyle(message).color).toBe(getComputedStyle(input).borderBottomColor);
  },
});

// An error replaces a missing message: only one shows, and the field is invalid.
export const ErrorOverMissing = meta.story({
  args: {
    look: FieldLook.Table,
    labelHidden: true,
    defaultValue: "4000",
    missing: demo({ key: "demo.step.writeInstruction" }),
    error: demo({ key: "demo.weightRange", values: { min: "1 kg", max: "500 kg" } }),
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Load (kg)" });
    await expect(input).toBeInvalid();
    await expect(input).not.toHaveAttribute("data-missing");
    await expect(canvas.queryByText("Write the instruction, or remove this step.")).toBeNull();
    await expect(getComputedStyle(input).borderBottomWidth).toBe("2px");
    await userEvent.tab();
    // Focus keeps the error's colour.
    await expect(getComputedStyle(input).borderBottomWidth).toBe("2px");
  },
});

export const MissingOutlined = meta.story({
  args: {
    unit: undefined,
    chars: undefined,
    defaultValue: "",
    label: demo({ key: "demo.step.instruction" }),
    missing: demo({ key: "demo.step.writeInstruction" }),
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(getComputedStyle(input).borderTopWidth).toBe("2px");
    await expect(input).not.toBeInvalid();
  },
});
