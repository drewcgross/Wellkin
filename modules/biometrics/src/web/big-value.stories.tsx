import { expect } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { BigValue } from "./big-value.tsx";

const meta = preview.meta({
  title: "Biometrics/Big value",
  component: BigValue,
  args: { number: "81.6", unit: "kg" },
});

const sizeOf = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize);

// The number large, its unit smaller beside it, read and copied as one value.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const number = canvas.getByText("81.6");
    const unit = canvas.getByText("kg");
    await expect(number.closest("p")).toHaveTextContent(/^81\.6 kg$/);
    await expect(sizeOf(unit)).toBeLessThan(sizeOf(number));
    await expect(unit.getBoundingClientRect().left).toBeGreaterThan(
      number.getBoundingClientRect().right,
    );
  },
});

// A count or a scale has no unit: the number alone, with no trailing space.
export const NoUnit = meta.story({
  args: { number: "6", unit: "" },
  play: async ({ canvas }) => {
    const value = canvas.getByText("6").closest("p");
    await expect(value?.textContent).toBe("6");
  },
});
