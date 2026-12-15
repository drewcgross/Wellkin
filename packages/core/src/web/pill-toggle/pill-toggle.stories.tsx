import { useState } from "react";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { PillToggle } from "./pill-toggle.tsx";

type View = "recorded" | "all";

const OPTIONS = [
  { value: "recorded", label: { key: "core.chart.range.1M" } },
  { value: "all", label: { key: "core.chart.range.All" } },
] as const;

/** Holds the choice, as a caller would. */
function Stateful({ initial }: { initial: View }) {
  const [value, setValue] = useState<View>(initial);
  return (
    <PillToggle
      label={{ key: "core.chart.range" }}
      options={OPTIONS}
      value={value}
      onChange={setValue}
    />
  );
}

const meta = preview.meta({
  title: "Core/PillToggle",
  component: Stateful,
  args: { initial: "recorded" },
});

export const FirstChosen = meta.story({
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole("button");
    await expect(first).toHaveAttribute("aria-pressed", "true");
    await expect(second).toHaveAttribute("aria-pressed", "false");
    // Chosen is weight as well as the tint.
    await expect(first?.firstElementChild).toHaveStyle({ fontWeight: "700" });
    await expect(second?.firstElementChild).toHaveStyle({ fontWeight: "400" });
  },
});

export const ChoosingAnother = meta.story({
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole("button");
    if (!first || !second) throw new Error("expected two options");
    await userEvent.click(second);
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(first).toHaveAttribute("aria-pressed", "false");
  },
});
