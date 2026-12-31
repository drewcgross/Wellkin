import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";
import { demo, withDemoText } from "../../../../../.storybook/demo-text.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { FieldLook } from "../form-field/field-look.ts";
import { seconds, TimeKind, type TimeValue } from "./time.ts";
import { TimeField, type TimeFieldProps } from "./time-field.tsx";

/** A time field holding its own value, as a form holds a draft. */
function Controlled({ value: initial, ...props }: TimeFieldProps) {
  const [value, setValue] = useState<TimeValue | null>(initial);
  return (
    <TimeField
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next);
        props.onChange(next);
      }}
    />
  );
}

const meta = preview.meta({
  title: "Core/TimeField",
  component: TimeField,
  decorators: [withDemoText],
  render: (args) => <Controlled {...args} />,
  args: {
    name: "recovery",
    label: demo({ key: "demo.time.recovery" }),
    kind: TimeKind.Recovery,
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

// Empty shows a muted dash, never 0 min, and isn't flagged.
export const Empty = meta.story({
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("");
    await expect(input).toHaveAttribute("placeholder", "–");
    await expect(input).not.toBeInvalid();
    await expect(getComputedStyle(input).fontVariantNumeric).toBe("tabular-nums");
    await expect(input.style.width).toContain("11ch");
  },
});

// The text is left alone while typing, and tidied on leaving the field or pressing Enter.
export const TidiesOnLeaveAndEnter = meta.story({
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "90");
    await expect(input).toHaveValue("90");
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(input).toHaveValue("1:30");
    await expect(args.onChange).toHaveBeenLastCalledWith(seconds(90));

    await userEvent.clear(input);
    await userEvent.type(input, "2 to 3 min{Enter}");
    await expect(input).toHaveValue("2–3 min");
    await expect(args.onChange).toHaveBeenLastCalledWith({ low: seconds(120), high: seconds(180) });

    // Leaving again with nothing changed reports nothing new.
    await userEvent.click(input);
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
});

// Every typed form, as tidied in a recovery field.
export const TypedForms = meta.story({
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    const rows: Array<[string, string]> = [
      ["5 min", "5 min"],
      ["5m", "5 min"],
      ["5 minutes", "5 min"],
      ["5:00", "5 min"],
      ["90 sec", "1:30"],
      ["1.5 min", "1:30"],
      ["1:30 min", "1:30"],
      ["2 – 3 min", "2–3 min"],
      ["60-90s", "1:00–1:30"],
      ["1-1:30", "1:00–1:30"],
      ["60-90", "1:00–1:30"],
      ["3-2 min", "2–3 min"],
      ["1h", "60 min"],
      ["1:15:00", "75 min"],
      ["2", "2 min"],
      ["0", ""],
    ];
    for (const [typed, shown] of rows) {
      await enter(input, typed);
      await expect(input).toHaveValue(shown);
    }
  },
});

// A bare number means minutes in a warm-up and seconds in a hold.
export const BareNumberByKind = meta.story({
  render: (args) => (
    <>
      <Controlled {...args} label={demo({ key: "demo.time.warmUp" })} kind={TimeKind.Minutes} />
      <Controlled {...args} label={demo({ key: "demo.time.hold" })} kind={TimeKind.Seconds} />
    </>
  ),
  play: async ({ canvas }) => {
    const warmUp = canvas.getByRole("textbox", { name: "Warm-up" });
    const hold = canvas.getByRole("textbox", { name: "Hold" });
    await enter(warmUp, "45");
    await enter(hold, "45");
    await expect(warmUp).toHaveValue("45 min");
    await expect(hold).toHaveValue("0:45");
  },
});

// Text that isn't a time stays as typed, with a message once the user leaves; fixing it clears it.
export const NotATime = meta.story({
  args: { onInvalidChange: fn() },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.type(input, "1:75");
    await expect(input).not.toBeInvalid();
    await userEvent.tab();
    await expect(input).toHaveValue("1:75");
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription("Enter a time like 1:30 or 2–3 min.");
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith("1:75");
    await expect(args.onChange).not.toHaveBeenCalled();

    await enter(input, "1:30");
    await expect(input).toHaveValue("1:30");
    await expect(input).not.toBeInvalid();
    await expect(canvas.queryByText("Enter a time like 1:30 or 2–3 min.")).toBeNull();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith(null);
  },
});

// A form knows of the text by the time the field is left, so it never counts as saved meanwhile.
export const ReportsAsItIsLeft = meta.story({
  args: { value: seconds(90), onInvalidChange: fn() },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "1:7");
    input.blur();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith("1:7");
    await expect(args.onInvalidChange).toHaveBeenCalledTimes(1);

    // Put right to the time it had, it says so as promptly, though the time didn't change.
    await userEvent.clear(input);
    await userEvent.type(input, "1:30");
    input.blur();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith(null);
    await expect(args.onInvalidChange).toHaveBeenCalledTimes(2);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
});

// Recovery between rounds has minus and plus: 15 seconds a press, display tidied each time.
export const Steps = meta.story({
  args: {
    value: seconds(105),
    look: FieldLook.Inline,
    // Each label's `{step}` is the step in words, filled in by the field.
    steps: { less: { key: "demo.time.lessRecovery" }, more: { key: "demo.time.moreRecovery" } },
  },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    const less = canvas.getByRole("button", { name: "15 seconds less recovery" });
    const more = canvas.getByRole("button", { name: "15 seconds more recovery" });
    await expect(more.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    await expect(more.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
    await expect(input).toHaveValue("1:45");

    await userEvent.click(more);
    await expect(input).toHaveValue("2 min");
    await expect(canvas.getByRole("status")).toHaveTextContent("2 minutes");
    await userEvent.click(more);
    await expect(input).toHaveValue("2:15");
    await expect(canvas.getByRole("status")).toHaveTextContent("2 minutes 15 seconds");
    await expect(args.onChange).toHaveBeenLastCalledWith(seconds(135));

    await userEvent.click(less);
    await userEvent.click(less);
    await expect(input).toHaveValue("1:45");
  },
});

// A range moves as a whole; minus never goes below zero, and reaching zero empties the field.
export const StepsRangeToEmpty = meta.story({
  args: { value: { low: seconds(15), high: seconds(30) }, steps: true },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    const less = canvas.getByRole("button", { name: "15 seconds less" });
    const more = canvas.getByRole("button", { name: "15 seconds more" });
    await userEvent.click(more);
    await expect(input).toHaveValue("0:30–0:45");
    await userEvent.click(less);
    await userEvent.click(less);
    await expect(input).toHaveValue("0:00–0:15");
    await userEvent.click(less);
    await expect(input).toHaveValue("");
    await expect(args.onChange).toHaveBeenLastCalledWith(null);

    // Minus on an empty field changes nothing; plus starts at 0:15.
    await userEvent.click(less);
    await expect(input).toHaveValue("");
    await expect(args.onChange).toHaveBeenCalledTimes(4);
    await userEvent.click(more);
    await expect(input).toHaveValue("0:15");
  },
});

// Screen readers hear the time in words, as the field's description: when focused, and once tidied.
export const SpokenInWords = meta.story({
  args: { value: seconds(90) },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveAccessibleDescription("1 minute 30 seconds");
    await enter(input, "2-3");
    await expect(input).toHaveValue("2–3 min");
    await expect(input).toHaveAccessibleDescription("2 to 3 minutes");
    // While a new time is typed, the old one isn't read as if it were still there.
    await userEvent.clear(input);
    await userEvent.type(input, "45");
    await expect(input).toHaveAccessibleDescription("");
    await enter(input, "");
    await expect(input).toHaveAccessibleDescription("");
  },
});

// Pace keeps the colon form, with its unit outside the box and read with the label.
export const Pace = meta.story({
  args: { kind: TimeKind.Pace, unit: "min/km", label: demo({ key: "demo.time.pace" }) },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Pace (min/km)" });
    await enter(input, "5:30-6");
    await expect(input).toHaveValue("5:30–6:00");
    await enter(input, "6");
    await expect(input).toHaveValue("6:00");
    await expect(canvas.getByText("min/km")).toHaveAttribute("aria-hidden", "true");
  },
});

// A value changed from outside, such as by Undo, replaces the text in the field.
export const ValueFromOutside = meta.story({
  render: function Render(args) {
    const [value, setValue] = useState<TimeValue | null>(seconds(90));
    return (
      <>
        <TimeField {...args} value={value} onChange={setValue} />
        <button type="button" onClick={() => setValue(seconds(180))}>
          Undo
        </button>
        <button type="button" onClick={() => setValue(seconds(90))}>
          Revert
        </button>
      </>
    );
  },
  args: { onInvalidChange: fn() },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("1:30");
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await expect(input).toHaveValue("3 min");

    // Text that isn't a time gives way to the new value, and the field is no longer invalid.
    await enter(input, "abc");
    await expect(input).toBeInvalid();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith("abc");
    await userEvent.click(canvas.getByRole("button", { name: "Revert" }));
    await expect(input).toHaveValue("1:30");
    await expect(input).not.toBeInvalid();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith(null);

    // Nor does it come back with the value it was typed over.
    await enter(input, "abc");
    await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
    await userEvent.click(canvas.getByRole("button", { name: "Revert" }));
    await expect(input).toHaveValue("1:30");
    await expect(input).not.toBeInvalid();
  },
});

// A form that kept text it couldn't use, such as while a step was closed, shows it as it was left.
export const TextKeptByTheForm = meta.story({
  args: { value: seconds(90), defaultInvalidText: "abc", onInvalidChange: fn() },
  play: async ({ canvas, args }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveValue("abc");
    await expect(input).toBeInvalid();
    await expect(args.onInvalidChange).not.toHaveBeenCalled();

    await enter(input, "1:30");
    await expect(input).not.toBeInvalid();
    await expect(args.onInvalidChange).toHaveBeenLastCalledWith(null);
  },
});

// Changed by the form later, such as by copying another field's text, it shows at once.
export const TextChangedByTheForm = meta.story({
  args: { value: seconds(90) },
  render: function Render(args) {
    const [text, setText] = useState<string | undefined>();
    return (
      <>
        <TimeField
          {...args}
          defaultInvalidText={text}
          onInvalidChange={(next) => setText(next ?? undefined)}
        />
        <button type="button" onClick={() => setText("abc")}>
          Copy
        </button>
        <button type="button" onClick={() => setText(undefined)}>
          Clear
        </button>
      </>
    );
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    await press("Copy");
    await expect(input).toHaveValue("abc");
    await expect(input).toBeInvalid();
    await press("Clear");
    await expect(input).toHaveValue("1:30");
    await expect(input).not.toBeInvalid();

    // Typed back to the same time, the form is told its text is gone.
    await press("Copy");
    await enter(input, "1:30");
    await expect(input).not.toBeInvalid();
    await press("Copy");
    await expect(input).toHaveValue("abc");
  },
});

/** The width of `chars` tabular digits in `input`'s font. */
function charsWidth(input: HTMLElement, chars: number): number {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;width:${chars}ch;font:inherit;font-variant-numeric:tabular-nums`;
  input.parentElement?.append(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}

/** An input's rendered width. */
const widthOf = (input: HTMLElement) => input.getBoundingClientRect().width;

// Pace is 8px wider than other time fields; outlined, a time field is 11 digits plus its frame.
export const PaceWidth = meta.story({
  render: (args) => (
    <>
      <Controlled {...args} />
      <Controlled
        {...args}
        kind={TimeKind.Pace}
        unit="min/km"
        label={demo({ key: "demo.time.pace" })}
      />
    </>
  ),
  play: async ({ canvas }) => {
    const recovery = canvas.getByRole("textbox", { name: "Recovery between rounds" });
    const pace = canvas.getByRole("textbox", { name: "Pace (min/km)" });
    await expect(Math.round(widthOf(recovery))).toBe(Math.round(charsWidth(recovery, 11) + 28));
    await expect(Math.round(widthOf(pace) - widthOf(recovery))).toBe(8);
  },
});

// At 320 every time field is 8px wider; pace too, by the same 8px.
export const WidthAt320 = meta.story({
  render: PaceWidth.input.render,
  parameters: {
    viewport: {
      options: { phone320: { name: "Phone 320", styles: { width: "320px", height: "640px" } } },
    },
  },
  globals: { viewport: { value: "phone320" } },
  play: async ({ canvas }) => {
    const recovery = canvas.getByRole("textbox", { name: "Recovery between rounds" });
    const pace = canvas.getByRole("textbox", { name: "Pace (min/km)" });
    await expect(Math.round(widthOf(recovery))).toBe(Math.round(charsWidth(recovery, 11) + 36));
    await expect(Math.round(widthOf(pace))).toBe(Math.round(widthOf(recovery)));
  },
});
