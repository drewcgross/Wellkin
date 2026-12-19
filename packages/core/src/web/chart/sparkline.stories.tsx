import { expect } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import type { ChartPoint, ChartScale } from "./series.ts";
import { Sparkline, SparklinePeriod } from "./sparkline.tsx";

const kg: ChartScale = { unit: "kg", step: 0.1, minSpan: { value: 2, unit: "kg" } };
const to = new Date("2026-03-01T09:30:00Z");
const from = new Date("2025-12-01T00:00:00Z");

const weight = (value: number, takenAt: string): ChartPoint => ({
  takenAt,
  value: { value, unit: "kg" },
});

const meta = preview.meta({
  title: "Core/Charts/Sparkline",
  component: Sparkline,
  args: {
    points: [
      weight(84.2, "2025-12-03T07:30:00.000Z"),
      weight(83.4, "2026-01-05T07:30:00.000Z"),
      weight(82.9, "2026-02-01T07:30:00.000Z"),
      weight(81.6, "2026-02-28T07:30:00.000Z"),
    ],
    scale: kg,
    from,
    to,
  },
});

const lineIn = (canvasElement: HTMLElement) => canvasElement.querySelector("svg polyline");
const dotsIn = (canvasElement: HTMLElement) => canvasElement.querySelectorAll("svg circle");

// The 90-day trend as one line, hidden from assistive technology: the row states the value.
export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector("svg");
    await expect(svg).toHaveAttribute("aria-hidden", "true");
    await expect(lineIn(canvasElement)?.getAttribute("points")?.split(" ")).toHaveLength(4);
    await expect(dotsIn(canvasElement)).toHaveLength(0);
  },
});

// No readings in the 90 days: text, no chart.
export const Empty = meta.story({
  name: "0 points",
  args: { points: [] },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("Not recorded yet")).toBeVisible();
    await expect(canvasElement.querySelector("svg")).toBeNull();
  },
});

// One reading: a single dot, centred vertically, and no line.
export const SinglePoint = meta.story({
  name: "1 point",
  args: { points: [weight(82.4, "2026-02-14T07:30:00.000Z")] },
  play: async ({ canvasElement }) => {
    const dots = dotsIn(canvasElement);
    await expect(dots).toHaveLength(1);
    const svg = canvasElement.querySelector("svg");
    await expect(dots[0]?.getAttribute("cy")).toBe(String(Number(svg?.getAttribute("height")) / 2));
    await expect(lineIn(canvasElement)).toBeNull();
  },
});

// Time-proportional: a point halfway through the window sits halfway along.
export const TimeProportional = meta.story({
  args: {
    points: [
      weight(84, "2025-12-01T00:00:00.000Z"),
      weight(83, new Date((from.getTime() + to.getTime()) / 2).toISOString()),
      weight(82, to.toISOString()),
    ],
  },
  play: async ({ canvasElement }) => {
    const xs = (lineIn(canvasElement)?.getAttribute("points") ?? "")
      .split(" ")
      .map((point) => Number(point.split(",")[0]));
    const width = Number(canvasElement.querySelector("svg")?.getAttribute("width"));
    await expect(xs[1]).toBeCloseTo(width / 2, 0);
    await expect(xs[0]).toBeLessThan(xs[1] ?? 0);
  },
});

// The period every sparkline covers, said once above them, muted.
export const Period = meta.story({
  render: () => (
    <div className="flex flex-col gap-2">
      <SparklinePeriod />
      <Sparkline
        points={[weight(84.2, "2025-12-03T07:30:00.000Z")]}
        scale={kg}
        from={from}
        to={to}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Trends show the last 3 months")).toHaveClass("text-text-muted");
  },
});

// Filling its container: as wide as the box it sits in, with a dot on the latest point.
export const Fill = meta.story({
  args: { fill: true },
  decorators: [
    (Story) => (
      <div style={{ width: 240 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector("svg");
    await expect(svg?.getBoundingClientRect().width).toBe(240);
    await expect(lineIn(canvasElement)?.getAttribute("points")?.split(" ")).toHaveLength(4);
    const latest = canvasElement.querySelector("svg [data-latest]");
    // The latest point is the line's last.
    await expect(latest?.getAttribute("x1")).toBe(
      lineIn(canvasElement)?.getAttribute("points")?.split(" ").at(-1)?.split(",")[0],
    );
  },
});

// Filling, one reading: the latest point's dot alone, no line.
export const FillSinglePoint = meta.story({
  name: "Fill, 1 point",
  args: { fill: true, points: [weight(82.4, "2026-02-14T07:30:00.000Z")] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg [data-latest]")).not.toBeNull();
    await expect(lineIn(canvasElement)).toBeNull();
  },
});
