import { useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FormField } from "./form-field.tsx";

const meta = preview.meta({
  title: "Core/FormField",
  component: FormField,
  decorators: [withDemoText],
  args: {
    name: "value",
    label: demo({ key: "demo.weight" }),
    unit: "kg",
    hint: demo({ key: "demo.weightHint" }),
    inputMode: "decimal",
  },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await expect(input).toHaveAccessibleDescription("Your weight this morning.");
    await expect(input).not.toBeInvalid();
    await expect(canvas.getByText("kg")).toBeVisible();

    await userEvent.click(canvas.getByText("Weight"));
    await expect(input).toHaveFocus();
    await userEvent.keyboard("82.4");
    await expect(input).toHaveValue("82.4");
  },
});

export const WithError = meta.story({
  args: {
    error: demo({ key: "demo.weightRange", values: { min: "20 kg", max: "400 kg" } }),
    defaultValue: "4",
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await expect(input).toBeInvalid();
    // The error is linked to the field, so a screen reader announces it with the hint.
    await expect(input).toHaveAccessibleDescription(
      "Your weight this morning. Enter a weight between 20 kg and 400 kg.",
    );
    // Never colour alone: the message is text, beside an icon.
    const message = canvas.getByText("Enter a weight between 20 kg and 400 kg.");
    await expect(message).toBeVisible();
    await expect(message.closest("p")?.querySelector("svg")).not.toBeNull();
  },
});

export const Disabled = meta.story({
  args: { disabled: true, defaultValue: "82.4" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await expect(input).toBeDisabled();
    await userEvent.type(input, "9", { pointerEventsCheck: 0 });
    await expect(input).toHaveValue("82.4");
  },
});

export const WithoutUnitOrHint = meta.story({
  args: { unit: undefined, hint: undefined },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await expect(input).not.toHaveAttribute("aria-describedby");
    await expect(canvas.queryByText("kg")).toBeNull();
  },
});

// 44px targets and the 12px text floor (spec #21), on every part of the field.
export const TargetAndTextSize = meta.story({
  args: { error: demo({ key: "demo.weightRange", values: { min: "20 kg", max: "400 kg" } }) },
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await expect(input.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    for (const element of canvasElement.querySelectorAll("label, input, p, span")) {
      await expect(Number.parseFloat(getComputedStyle(element).fontSize)).toBeGreaterThanOrEqual(
        12,
      );
    }
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await expect(input).toHaveStyle({ outlineStyle: "solid", outlineWidth: "2px" });
  },
});

// The unit sits inside the field's box, at its end, clear of what is typed.
export const UnitInside = meta.story({
  play: async ({ canvas }) => {
    const box = canvas.getByRole("textbox", { name: "Weight" }).getBoundingClientRect();
    const unit = canvas.getByText("kg").getBoundingClientRect();
    await expect(unit.left).toBeGreaterThan(box.left);
    await expect(unit.right).toBeLessThan(box.right);
    await expect(unit.top).toBeGreaterThanOrEqual(box.top);
    await expect(unit.bottom).toBeLessThanOrEqual(box.bottom);
    await expect(box.right - unit.right).toBeLessThan(box.width / 4);
  },
});

// Context for the value, such as the last one recorded, is shown beside the label, at the
// field's end, and read with the field before its hint.
export const WithContext = meta.story({
  args: { context: "Last: 81.6 kg · Feb 27, 2026" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    const label = canvas.getByText("Weight").getBoundingClientRect();
    const context = canvas.getByText("Last: 81.6 kg · Feb 27, 2026").getBoundingClientRect();
    await expect(context.bottom).toBeLessThanOrEqual(input.getBoundingClientRect().top);
    await expect(context.top).toBeLessThan(label.bottom);
    await expect(Math.round(context.right)).toBe(Math.round(input.getBoundingClientRect().right));
    await expect(input).toHaveAccessibleDescription(
      "Last: 81.6 kg · Feb 27, 2026 Your weight this morning.",
    );
    await expect(input).toHaveValue("");
  },
});

// Where the space is tight, the label is shown inside the empty box as its placeholder instead of
// above it; it still names the field.
export const LabelInside = meta.story({
  args: { labelInside: true, unit: undefined, hint: undefined },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await expect(input).toHaveAttribute("placeholder", "Weight");
    await expect(canvas.getByText("Weight").getBoundingClientRect().width).toBeLessThanOrEqual(1);
  },
});

// An action for the field, such as removing it from a form, sits level with the input at its end
// and comes after it in tab order.
export const WithAction = meta.story({
  args: { action: <button type="button">Remove</button> },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    const action = canvas.getByRole("button", { name: "Remove" });
    const box = input.getBoundingClientRect();
    const actionBox = action.getBoundingClientRect();
    await expect(actionBox.left).toBeGreaterThanOrEqual(box.right);
    await expect(actionBox.top).toBeGreaterThanOrEqual(box.top);
    await expect(actionBox.bottom).toBeLessThanOrEqual(box.bottom);
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.tab();
    await expect(action).toHaveFocus();
  },
});

function CheckedOnLeaving({ onPress }: { onPress: () => void }) {
  const [isWrong, setWrong] = useState(false);
  return (
    <>
      <FormField
        label={demo({ key: "demo.weight" })}
        onBlur={() => setWrong(true)}
        error={
          isWrong
            ? demo({ key: "demo.weightRange", values: { min: "20 kg", max: "400 kg" } })
            : undefined
        }
      />
      <button type="button" onClick={onPress}>
        Save
      </button>
    </>
  );
}

const pressed = fn();

// A press that leaves the field finds its button where it was: the error it brings waits for the
// click. Leaving by keyboard shows the error at once.
export const ErrorWaitsForTheClick = meta.story({
  beforeEach: () => {
    pressed.mockClear();
  },
  render: () => <CheckedOnLeaving onPress={pressed} />,
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    const save = canvas.getByRole("button", { name: "Save" });
    await userEvent.click(input);
    const { top } = save.getBoundingClientRect();
    const user = userEvent.setup();
    await user.pointer({ keys: "[MouseLeft>]", target: save });
    await expect(input).not.toHaveFocus();
    await expect(save.getBoundingClientRect().top).toBe(top);
    await user.pointer({ keys: "[/MouseLeft]", target: save });
    await expect(pressed).toHaveBeenCalledOnce();
    await waitFor(() => expect(input).toBeInvalid());
    await expect(save.getBoundingClientRect().top).toBeGreaterThan(top);
  },
});

export const ErrorAtOnceByKeyboard = meta.story({
  render: () => <CheckedOnLeaving onPress={pressed} />,
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Weight" });
    await userEvent.click(input);
    await userEvent.tab();
    await expect(input).toBeInvalid();
  },
});
