import { expect, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FieldLook } from "./field-look.ts";
import { TextAreaField } from "./text-area-field.tsx";

const meta = preview.meta({
  title: "Core/TextAreaField",
  component: TextAreaField,
  decorators: [withDemoText],
  args: { name: "instruction", label: demo({ key: "demo.step.instruction" }), rows: 1 },
});

// The field grows with what is typed rather than scrolling, and can't be dragged to a size.
export const Outlined = meta.story({
  args: { hint: demo({ key: "demo.weightHint" }) },
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(canvas.getByText("Instruction")).toBeVisible();
    await expect(textarea).toHaveAccessibleDescription("Your weight this morning.");
    const style = getComputedStyle(textarea);
    await expect(style.resize).toBe("none");
    await expect(style.borderTopWidth).toBe("1px");
    const empty = textarea.getBoundingClientRect().height;
    await expect(empty).toBeGreaterThanOrEqual(44);

    await userEvent.type(textarea, "Hold the bar{Enter}Brace{Enter}Lower slowly");
    await expect(textarea.getBoundingClientRect().height).toBeGreaterThan(empty + 40);
  },
});

export const Inline = meta.story({
  args: { look: FieldLook.Inline },
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(getComputedStyle(textarea).borderTopWidth).toBe("0px");
    await expect(getComputedStyle(textarea).borderBottomWidth).toBe("1px");
    await userEvent.tab();
    await expect(textarea).toHaveFocus();
    await expect(getComputedStyle(textarea).borderBottomWidth).toBe("2px");
  },
});

// An empty instruction is missing, in amber, until it is written; its label is hidden but read.
export const Missing = meta.story({
  args: {
    look: FieldLook.Inline,
    labelHidden: true,
    missing: demo({ key: "demo.step.writeInstruction" }),
  },
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(textarea).toHaveAttribute("data-missing", "true");
    await expect(textarea).not.toBeInvalid();
    await expect(textarea).toHaveAccessibleDescription(
      "Write the instruction, or remove this step.",
    );
    await expect(canvas.getByText("Instruction").getBoundingClientRect().width).toBeLessThanOrEqual(
      1,
    );
    const message = canvas.getByText("Write the instruction, or remove this step.");
    const border = getComputedStyle(textarea).borderBottomColor;
    await expect(getComputedStyle(textarea).borderBottomWidth).toBe("2px");
    await expect(border).toBe(getComputedStyle(message).color);
    await userEvent.tab();
    await expect(getComputedStyle(textarea).borderBottomColor).toBe(border);
  },
});

export const WithError = meta.story({
  args: {
    defaultValue: "x",
    missing: demo({ key: "demo.step.writeInstruction" }),
    error: demo({ key: "demo.weightRange", values: { min: "2", max: "500" } }),
  },
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(textarea).toBeInvalid();
    await expect(textarea).not.toHaveAttribute("data-missing");
    await expect(textarea).toHaveAccessibleDescription("Enter a weight between 2 and 500.");
    await expect(getComputedStyle(textarea).borderTopWidth).toBe("2px");
  },
});
