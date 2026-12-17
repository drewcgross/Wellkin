import { useState } from "react";
import { expect, fireEvent, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../../.storybook/date-time-formats.ts";
import { StoryTimeZone } from "../../../../../.storybook/time-zones.ts";
import { type ChartRange, DEFAULT_CHART_RANGE } from "../../chart/range.ts";
import { fixedClock } from "../../time/clock.ts";
import { ClockProvider } from "../clock/clock.tsx";
import { ChartNoneInRange, ChartSummary } from "./chart-summary.tsx";
import { RangePicker } from "./range-picker.tsx";
import type { ChartPoint, ChartScale } from "./series.ts";
import { TimeSeriesChart } from "./time-series-chart.tsx";

const kg: ChartScale = { unit: "kg", step: 0.1, minSpan: { value: 2, unit: "kg" } };
const lb: ChartScale = { unit: "lb", step: 0.1, minSpan: { value: 2, unit: "kg" } };
const to = new Date("2026-03-01T09:30:00Z");
const from = new Date("2025-12-01T00:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

const weight = (value: number, takenAt: string): ChartPoint => ({
  takenAt,
  value: { value, unit: "kg" },
});

// A dozen weights over three months, with two readings on 10 February.
const weights: ChartPoint[] = [
  weight(84.2, "2025-12-03T07:30:00.000Z"),
  weight(83.9, "2025-12-12T07:30:00.000Z"),
  weight(84.6, "2025-12-27T07:30:00.000Z"),
  weight(83.4, "2026-01-05T07:30:00.000Z"),
  weight(83.1, "2026-01-14T07:30:00.000Z"),
  weight(82.8, "2026-01-23T07:30:00.000Z"),
  weight(82.9, "2026-02-01T07:30:00.000Z"),
  weight(82.2, "2026-02-10T07:30:00.000Z"),
  weight(82.6, "2026-02-10T19:00:00.000Z"),
  weight(81.9, "2026-02-18T07:30:00.000Z"),
  weight(82.1, "2026-02-24T07:30:00.000Z"),
  weight(81.6, "2026-02-28T07:30:00.000Z"),
];

// Twice a day for three months: too dense for dots.
const dense: ChartPoint[] = Array.from({ length: 180 }, (_, index) =>
  weight(
    83 + Math.sin(index / 9) * 1.2 - index * 0.005,
    new Date(from.getTime() + index * (DAY / 2) + 7 * 60 * 60 * 1000).toISOString(),
  ),
);

const chartSvg = (canvasElement: HTMLElement) =>
  waitFor(() => {
    const svg = canvasElement.querySelector("svg.recharts-surface");
    if (!svg) throw new Error("chart not rendered yet");
    return svg;
  });
const yTicksIn = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll(".recharts-yAxis-tick-labels text, .yAxis text")].map(
    (tick) => tick.textContent,
  );
const dotsIn = (canvasElement: HTMLElement) =>
  canvasElement.querySelectorAll(".recharts-line-dots circle").length;

/** Moves the mouse over the chart at the `index`th dot, as a pointer user would. */
async function pointAt(canvasElement: HTMLElement, index: number) {
  const dot = await waitFor(() => {
    const found = canvasElement.querySelectorAll(".recharts-line-dots circle")[index];
    if (!found) throw new Error(`dot ${index} not rendered yet`);
    return found;
  });
  const { x, y, width, height } = dot.getBoundingClientRect();
  const wrapper = canvasElement.querySelector(".recharts-wrapper");
  if (!wrapper) throw new Error("chart not rendered");
  await fireEvent.mouseMove(wrapper, { clientX: x + width / 2, clientY: y + height / 2 });
}

const meta = preview.meta({
  title: "Core/Charts/TimeSeriesChart",
  component: TimeSeriesChart,
  args: {
    points: weights,
    scale: kg,
    from,
    to,
    prefs: { timeZone: StoryTimeZone.London, ...StoryFormats.Default },
  },
  // Now is the range's end: dates this year drop the year, last year's keep it.
  decorators: [
    (Story) => (
      <ClockProvider clock={fixedClock(to)}>
        <Story />
      </ClockProvider>
    ),
  ],
});

// Raw points joined by one line, each with a dot, the area under it filled. The SVG is hidden from
// assistive technology.
export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const svg = await chartSvg(canvasElement);
    await waitFor(() => expect(svg.querySelector(".recharts-area-area")).not.toBeNull());
    await expect(svg.closest("[aria-hidden='true']")).not.toBeNull();
    await expect(svg).not.toHaveAttribute("tabindex");
    await waitFor(() => expect(dotsIn(canvasElement)).toBe(12));
    // The y-axis is fitted to the data, never starting at zero; its ticks are bare numbers.
    await waitFor(() => expect(yTicksIn(canvasElement)).toEqual(["82.0", "83.0", "84.0"]));
  },
});

// Values in the user's unit: the same readings in pounds.
export const Imperial = meta.story({
  args: { scale: lb },
  play: async ({ canvasElement }) => {
    await chartSvg(canvasElement);
    await waitFor(() =>
      expect(yTicksIn(canvasElement)).toEqual(["180.0", "182.0", "184.0", "186.0"]),
    );
  },
});

// Above about 60 points the dots are dropped and only the line remains.
export const Dense = meta.story({
  args: { points: dense },
  play: async ({ canvasElement }) => {
    await chartSvg(canvasElement);
    await expect(dotsIn(canvasElement)).toBe(0);
  },
});

// One reading: a single dot, centred on a y-domain of the measurement's minimum span.
export const SinglePoint = meta.story({
  args: { points: [weight(82.4, "2026-02-14T08:00:00.000Z")] },
  play: async ({ canvasElement }) => {
    await chartSvg(canvasElement);
    await waitFor(() => expect(dotsIn(canvasElement)).toBe(1));
    await waitFor(() => expect(yTicksIn(canvasElement)).toEqual(["81.5", "82.0", "82.5", "83.0"]));
  },
});

// A bounded scale: the y-axis is fixed to its bounds, not fitted to the values, and each end
// carries its label.
export const Scale = meta.story({
  args: {
    points: [3, 5, 4, 6].map((value, index) => ({
      takenAt: `2026-02-${String(10 + index * 4)}T08:00:00.000Z`,
      value: { value, unit: "scale:0-10" },
    })),
    scale: {
      unit: "scale:0-10",
      step: 1,
      minSpan: { value: 10, unit: "scale:0-10" },
      bounds: { min: 0, max: 10, lowLabel: "None", highLabel: "Worst imaginable" },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await chartSvg(canvasElement);
    await waitFor(() => expect(yTicksIn(canvasElement)).toEqual(["0", "2", "4", "6", "8", "10"]));
    await expect(canvas.getByText("None")).toBeInTheDocument();
    await expect(canvas.getByText("Worst imaginable")).toBeInTheDocument();
  },
});

// A goal line: dashed in the goal colour, labelled, and inside the y-domain even when the data
// never reaches it.
export const GoalLine = meta.story({
  args: { goal: { value: { value: 78, unit: "kg" }, label: "At or below 78.0 kg" } },
  play: async ({ canvas, canvasElement }) => {
    await chartSvg(canvasElement);
    const line = await waitFor(() => {
      const found = canvasElement.querySelector(".wk-chart-goal line");
      if (!found) throw new Error("goal line not rendered yet");
      return found;
    });
    await expect(line).toHaveAttribute("stroke", "var(--wk-chart-goal)");
    await expect(line).toHaveAttribute("stroke-dasharray");
    await expect(canvas.getByText("At or below 78.0 kg")).toBeInTheDocument();
    await waitFor(() => expect(yTicksIn(canvasElement)).toEqual(["78.0", "80.0", "82.0", "84.0"]));
  },
});

// A labelled vertical marker at an instant, such as when a goal started.
export const Marker = meta.story({
  args: { marker: { at: new Date("2026-01-20T10:00:00Z"), label: "Started" } },
  play: async ({ canvas, canvasElement }) => {
    await chartSvg(canvasElement);
    await waitFor(() =>
      expect(canvasElement.querySelector(".wk-chart-marker line")).not.toBeNull(),
    );
    await expect(canvas.getByText("Started")).toBeInTheDocument();
  },
});

// The tooltip shows the value and date, plus the time on a day with more than one reading.
export const Tooltip = meta.story({
  play: async ({ canvasElement }) => {
    await chartSvg(canvasElement);
    const tooltip = () => canvasElement.querySelector(".recharts-tooltip-wrapper");
    await pointAt(canvasElement, 0);
    await waitFor(() => expect(tooltip()).toHaveTextContent("84.2 kgDec 3, 2025"));
    await pointAt(canvasElement, 8);
    await waitFor(() => expect(tooltip()).toHaveTextContent("82.6 kgFeb 10, 7:00 PM"));
  },
});

// The visible text alternative: count, range and dates, first/lowest/highest/latest.
export const Summary = meta.story({
  render: (args) => <ChartSummary {...args} range={DEFAULT_CHART_RANGE} />,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("12 readings in the last 3 months, Dec 1, 2025 to Mar 1."),
    ).toBeVisible();
    const facts = canvas.getAllByRole("definition").map((item) => item.textContent);
    await expect(facts).toEqual([
      "84.2 kg on Dec 3, 2025",
      "81.6 kg on Feb 28",
      "84.6 kg on Dec 27, 2025",
      "81.6 kg on Feb 28",
    ]);
    await expect(canvas.getAllByRole("term").map((item) => item.textContent)).toEqual([
      "First",
      "Lowest",
      "Highest",
      "Latest",
    ]);
  },
});

// With a goal line shown, the text alternative states the goal too.
export const SummaryWithGoal = meta.story({
  render: (args) => (
    <ChartSummary
      {...args}
      range={DEFAULT_CHART_RANGE}
      goal={{ value: { value: 78, unit: "kg" }, label: "At or below 78.0 kg" }}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("term").at(-1)).toHaveTextContent("Goal");
    await expect(canvas.getAllByRole("definition").at(-1)).toHaveTextContent("At or below 78.0 kg");
  },
});

// All has no range start: the span starts at the first reading.
export const SummaryAll = meta.story({
  render: (args) => <ChartSummary {...args} range="All" from={null} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("12 readings in all, Dec 3, 2025 to Mar 1.")).toBeVisible();
  },
});

export const SummarySinglePoint = meta.story({
  args: { points: [weight(82.4, "2026-02-14T08:00:00.000Z")], scale: lb },
  render: (args) => <ChartSummary {...args} range="1M" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^1 reading in the last month/)).toBeVisible();
    await expect(canvas.getAllByRole("definition")[0]).toHaveTextContent(/^181\.7 lb on Feb 14$/);
  },
});

// Nothing in the range: no axes, the latest reading instead.
export const NoneInRange = meta.story({
  render: (args) => (
    <ChartNoneInRange
      range="1M"
      latest={weight(82.4, "2025-11-20T08:00:00.000Z")}
      scale={args.scale}
      prefs={args.prefs}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByText("No readings in the last month. Last: 82.4 kg · Nov 20, 2025"),
    ).toBeVisible();
    await expect(canvasElement.querySelector("svg")).toBeNull();
  },
});

function Picker() {
  const [range, setRange] = useState<ChartRange>(DEFAULT_CHART_RANGE);
  return <RangePicker value={range} onChange={setRange} />;
}

// 1M / 3M / 1Y / All, opening on 3M; the choice is a pressed toggle, not colour alone.
export const Ranges = meta.story({
  render: () => <Picker />,
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Range" });
    await expect(group).toBeVisible();
    const pressed = () =>
      canvas.getAllByRole("button", { pressed: true }).map((button) => button.textContent);
    await expect(pressed()).toEqual(["3M"]);
    await userEvent.click(canvas.getByRole("button", { name: "1Y" }));
    await expect(pressed()).toEqual(["1Y"]);
    await expect(canvas.getByRole("button", { name: "1Y" }).firstElementChild).toHaveClass(
      "font-bold",
    );
  },
});
