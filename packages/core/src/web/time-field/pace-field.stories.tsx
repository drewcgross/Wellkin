import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { type Pace, PaceBasis, type PaceValue } from "../../units/pace.ts";
import { UnitSystem } from "../../user/user.ts";
import { PaceField, type PaceFieldProps } from "./pace-field.tsx";

/** A pace field holding its own value, as a form holds a draft. */
function Controlled({ value: initial, ...props }: PaceFieldProps) {
  const [value, setValue] = useState<PaceValue | null>(initial);
  return (
    <PaceField
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        props.onChange(next);
      }}
    />
  );
}

const pace = (value: number): Pace => ({ value, unit: "ms-per-km" });

const meta = preview.meta({
  title: "Core/PaceField",
  component: PaceField,
  decorators: [withDemoText],
  render: (args) => <Controlled {...args} />,
  args: {
    name: "pace",
    label: demo({ key: "demo.time.pace" }),
    basis: PaceBasis.KilometerOrMile,
    unitSystem: UnitSystem.Metric,
    value: null,
    onChange: fn(),
  },
});

/** Types `typed` over what the field holds and leaves it. */
async function enter(input: HTMLElement, typed: string) {
  await userEvent.clear(input);
  if (typed !== "") await userEvent.type(input, typed);
  await userEvent.tab();
}

// The same easy run, row and swim as each unit system shows them, exact and as a range.
export const EveryUnit = meta.story({
  render: (args) => (
    <div className="flex flex-col gap-4">
      <PaceField {...args} value={{ low: pace(330_000), high: pace(360_000) }} />
      <PaceField
        {...args}
        unitSystem={UnitSystem.Imperial}
        value={{ low: pace(330_000), high: pace(360_000) }}
      />
      <PaceField {...args} basis={PaceBasis.FiveHundredMeters} value={pace(250_000)} />
      <PaceField
        {...args}
        basis={PaceBasis.HundredMetersOrYards}
        value={{ low: pace(1_100_000), high: pace(1_200_000) }}
      />
      <PaceField
        {...args}
        basis={PaceBasis.HundredMetersOrYards}
        unitSystem={UnitSystem.Imperial}
        value={{ low: pace(1_100_000), high: pace(1_200_000) }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const rows = [
      ["Pace (min/km)", "5:30–6:00", "5 minutes 30 seconds to 6 minutes per kilometer"],
      ["Pace (min/mi)", "8:51–9:39", "8 minutes 51 seconds to 9 minutes 39 seconds per mile"],
      ["Pace (min/500 m)", "2:05", "2 minutes 5 seconds per 500 meters"],
      ["Pace (min/100 m)", "1:50–2:00", "1 minute 50 seconds to 2 minutes per 100 meters"],
      [
        "Pace (min/100 yd)",
        "1:41–1:50",
        "1 minute 41 seconds to 1 minute 50 seconds per 100 yards",
      ],
    ] as const;
    for (const [name, shown, spoken] of rows) {
      const input = canvas.getByRole("textbox", { name });
      await expect(input).toHaveValue(shown);
      await expect(input).toHaveAccessibleDescription(spoken);
    }
  },
});

// Typed text is tidied to the colon form and reported in the canonical unit; clearing it is null.
export const TypesAndClears = meta.story({
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox", { name: "Pace (min/km)" });
    await expect(input).toHaveAttribute("placeholder", "–");
    await enter(input, "6-5:30");
    await expect(input).toHaveValue("5:30–6:00");
    await expect(args.onChange).toHaveBeenLastCalledWith({
      low: pace(330_000),
      high: pace(360_000),
    });
    await enter(input, "6");
    await expect(input).toHaveValue("6:00");
    await expect(args.onChange).toHaveBeenLastCalledWith(pace(360_000));
    await enter(input, "");
    await expect(input).toHaveValue("");
    await expect(input).toHaveAccessibleDescription("");
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
});

// A pace set per km reads as whole seconds per mile, and visiting the field doesn't round it.
export const UnchangedInOtherUnits = meta.story({
  args: { unitSystem: UnitSystem.Imperial, value: pace(360_000) },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox", { name: "Pace (min/mi)" });
    await expect(input).toHaveValue("9:39");
    await userEvent.click(input);
    await userEvent.tab();
    await enter(input, "9:39");
    await expect(input).toHaveValue("9:39");
    await expect(args.onChange).not.toHaveBeenCalled();
  },
});

// Text that isn't a time stays as typed, with a message, until it is corrected.
export const NotAPace = meta.story({
  args: { onInvalidChange: fn() },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await enter(input, "6:00");
    await enter(input, "fast");
    await expect(input).toHaveValue("fast");
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription("Enter a time like 1:30 or 2–3 min.");
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith("fast");
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
});

// It reports that text as it is left, as every time field does.
export const ReportsAsItIsLeft = meta.story({
  args: { onInvalidChange: fn() },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "fast");
    input.blur();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith("fast");
    await expect(args.onInvalidChange).toHaveBeenCalledTimes(1);
  },
});
