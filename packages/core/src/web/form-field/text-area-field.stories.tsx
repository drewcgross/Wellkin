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
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole("textbox", { name: "Instruction" });
    const style = getComputedStyle(textarea);
    await expect(style.resize).toBe("none");
    await expect(style.paddingTop).toBe("10px");
    await expect(style.paddingBottom).toBe("8px");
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
    await expect(getComputedStyle(textarea).borderBottomWidth).toBe("2px");
  },
});

// An empty instruction is missing, in amber, until it is written.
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
  },
});

export const WithError = meta.story({
  args: {
    defaultValue: "x",
    error: demo({ key: "demo.weightRange", values: { min: "2", max: "500" } }),
  },
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole("textbox", { name: "Instruction" });
    await expect(textarea).toBeInvalid();
    await expect(getComputedStyle(textarea).borderTopWidth).toBe("2px");
  },
});
