import type { Quantity } from "@wellkin/core";

const WIDTH = 120;
const HEIGHT = 32;
const PAD = 3;

export interface GoalSparklineProps {
  /** The goal's metric values since it started, oldest first. */
  points: readonly { takenAt: string; value: Quantity }[];
  /** The goal's start and the end of the line: time-proportional between the two. */
  from: Date;
  to: Date;
}

/**
 * A goal row's sparkline since the goal started: raw values joined by one line, time-proportional,
 * y fitted to the values (never zero-based). Decorative: the row states the current value and
 * what remains in text. No values draws nothing; one draws a dot.
 */
export function GoalSparkline({ points, from, to }: GoalSparklineProps) {
  if (points.length === 0) return null;
  const start = from.getTime();
  const span = Math.max(to.getTime() - start, 1);
  const values = points.map(({ value }) => value.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const x = (takenAt: string) =>
    PAD + (Math.min(Math.max(Date.parse(takenAt) - start, 0), span) / span) * (WIDTH - 2 * PAD);
  // A flat or single-value series sits mid-height.
  const y = (value: number) =>
    high === low ? HEIGHT / 2 : PAD + ((high - value) / (high - low)) * (HEIGHT - 2 * PAD);
  const coordinates = points.map(({ takenAt, value }) => ({ cx: x(takenAt), cy: y(value.value) }));

  return (
    <svg
      aria-hidden="true"
      data-testid="goal-sparkline"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-8 w-30 shrink-0"
    >
      {coordinates.length === 1 ? (
        <circle
          cx={coordinates[0]?.cx}
          cy={coordinates[0]?.cy}
          r={2.5}
          fill="var(--wk-chart-series)"
        />
      ) : (
        <polyline
          points={coordinates.map(({ cx, cy }) => `${cx},${cy}`).join(" ")}
          fill="none"
          stroke="var(--wk-chart-series)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
