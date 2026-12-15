import { expect } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { readAloud } from "../../../../.storybook/read-aloud.ts";
import { BigValue } from "./big-value.tsx";

const meta = preview.meta({
  title: "Biometrics/Big value",
  component: BigValue,
  args: { number: "81.6", unit: "kg", spaced: true },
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
  args: { number: "6", unit: "", spaced: false },
  play: async ({ canvas }) => {
    const value = canvas.getByText("6").closest("p");
    await expect(value?.textContent).toBe("6");
  },
});

// A unit written against its number ("%", "°C") keeps no space before it, read or copied.
export const UnspacedUnit = meta.story({
  args: { number: "22.5", unit: "%", spaced: false },
  play: async ({ canvas }) => {
    const number = canvas.getByText("22.5");
    const unit = canvas.getByText("%");
    await expect(number.closest("p")?.textContent).toBe("22.5%");
    await expect(sizeOf(unit)).toBeLessThan(sizeOf(number));
    await expect(
      unit.getBoundingClientRect().left - number.getBoundingClientRect().right,
    ).toBeLessThan(2);
  },
});

// A scale's value is shown "7 / 10" but read aloud "7 out of 10": a screen reader would say "slash".
export const Scale = meta.story({
  args: { number: "7 / 10", spoken: "7 out of 10", unit: "", spaced: false },
  play: async ({ canvas }) => {
    const shown = canvas.getByText("7 / 10");
    await expect(shown).toBeVisible();
    await expect(readAloud(shown.closest("p") ?? shown)).toBe("7 out of 10");
  },
});
