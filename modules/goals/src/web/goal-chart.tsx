import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  type ChartRange,
  DEFAULT_CHART_RANGE,
  type DescriptorOf,
  rangeWindow,
  type QuantityDisplay,
} from "@wellkin/core";
import {
  Button,
  ChartCaption,
  ChartFacts,
  ChartNoneInRange,
  RangePicker,
  TimeSeriesChart,
  useClock,
  useText,
} from "@wellkin/core/web";
import { useId, useState } from "react";
import type { GoalsMessages } from "../../messages.ts";
import { chartScale, type Goal, type Prefs } from "./display.ts";
import { targetText } from "./goal-row.tsx";
import { goalValuesFromQuery } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type Point = NonNullable<Extract<Goal["progress"], { available: true }>["current"]>;

export interface GoalChartProps {
  goal: Goal;
  /** The metric's latest value: there is a chart only once there is one. */
  latest: Point;
  display: QuantityDisplay;
  prefs: Prefs;
}

/**
 * The goal's "Over time" chart: the metric's observed values in a range that opens on 3M and is
 * never persisted, the dashed goal line and a Started marker. Laid out as a measurement's chart
 * is, from core's parts: a caption under the title, and the first, lowest and highest values
 * below. The target is the page's heading and the current value its first tile, so neither is
 * repeated.
 */
export function GoalChart({ goal, latest, display, prefs }: GoalChartProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const titleId = useId();
  const client = useClient();
  const [range, setRange] = useState<ChartRange>(DEFAULT_CHART_RANGE);
  const now = useClock().now();
  const span = rangeWindow(range, now, prefs.timeZone);
  const points = useQuery(goalValuesFromQuery(client, goal.id, span.from?.toISOString()));

  const scale = chartScale(display);
  // A value may be up to five minutes ahead of this device's clock.
  const lastTaken = points.data?.at(-1)?.takenAt;
  const to = lastTaken && Date.parse(lastTaken) > now.getTime() ? new Date(lastTaken) : now;
  const goalLine = { value: goal.target, label: say(targetText(goal, display)) };
  const chart = { scale, from: span.from, to, prefs, goal: goalLine };

  return (
    <section aria-labelledby={titleId} className="card flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h3 id={titleId} className="text-text-strong text-lg font-semibold">
            {say({ key: "modules.goals.chart.title" })}
          </h3>
          {points.data && (
            <ChartCaption points={points.data} scale={scale} range={range} prefs={prefs} />
          )}
        </div>
        <RangePicker value={range} onChange={setRange} />
      </div>
      {points.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-4">
          <p>{say({ key: "modules.goals.chart.failed" })}</p>
          <Button variant="secondary" onClick={() => void points.refetch()}>
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
      ) : points.data === undefined ? null : points.data.length === 0 ? (
        range !== "All" && (
          <ChartNoneInRange range={range} latest={latest} scale={scale} prefs={prefs} />
        )
      ) : (
        <>
          <TimeSeriesChart
            points={points.data}
            marker={{
              at: new Date(goal.createdAt),
              label: say({ key: "modules.goals.chart.started" }),
            }}
            {...chart}
          />
          <ChartFacts points={points.data} scale={scale} range={range} prefs={prefs} />
        </>
      )}
    </section>
  );
}
