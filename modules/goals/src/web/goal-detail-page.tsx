import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { ChevronLeft } from "lucide-react";
import { Link, useParams } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import {
  type Goal,
  type GoalMetric,
  goalDisplay,
  type MetricDisplay,
  type Prefs,
} from "./display.ts";
import { GoalChart } from "./goal-chart.tsx";
import { targetText } from "./goal-row.tsx";
import { GoalTiles } from "./goal-tiles.tsx";
import { GoalTimeline } from "./goal-timeline.tsx";
import { goalHistoryQuery, goalQuery, metricsQuery, prefsQuery } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type Events = Parameters<typeof GoalTimeline>[0]["events"];

interface GoalDetailData {
  goal: Goal;
  metric: Pick<GoalMetric, "name"> | null;
  display: MetricDisplay;
  events: Events;
  prefs: Prefs;
}

/**
 * One goal at `/goals/:id` (spec #21 "Goals"): its target, the tiles, the 3M-default chart against
 * the goal line with a Started marker, and its history. While the metric's module is unavailable
 * the goal is kept read-only: no tiles and no chart, only what was set and how it evolved.
 */
export function GoalDetailPage() {
  const { id = "" } = useParams();
  const client = useClient();
  const page = useQueries({
    queries: [
      goalQuery(client, id),
      goalHistoryQuery(client, id),
      metricsQuery(client),
      prefsQuery(client),
    ],
    combine: ([goal, history, metrics, prefs]): PageQuery<GoalDetailData> => {
      const all = [goal, history, metrics, prefs];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      if (goal.isSuccess && history.isSuccess && metrics.isSuccess && prefs.isSuccess) {
        const metric = metrics.data.items.find(
          ({ id: metricId }) => metricId === goal.data.metricId,
        );
        return {
          status: "success",
          data: {
            goal: goal.data,
            metric: metric ?? null,
            display: goalDisplay(goal.data, metric ?? null, prefs.data),
            events: history.data.items,
            prefs: prefs.data,
          },
          refetch,
        };
      }
      return { status: all.some((query) => query.isError) ? "error" : "pending", refetch };
    },
  });

  return <PageLoad query={page}>{(data) => <GoalDetail {...data} />}</PageLoad>;
}

function GoalDetail({ goal, metric, display, events, prefs }: GoalDetailData) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const { progress } = goal;

  return (
    <div className="flex flex-col gap-6">
      <Link to="/goals" className="inline-flex min-h-11 items-center gap-1 self-start">
        <ChevronLeft aria-hidden className="size-5" />
        {say({ key: "modules.goals.name" })}
      </Link>
      <div className="flex flex-col gap-1">
        <p className="text-text-muted text-sm font-semibold tracking-wide uppercase">
          {say({
            key: `modules.goals.detail.eyebrow.${goal.state}`,
            values: { measure: metric?.name ?? goal.metricId },
          })}
        </p>
        <h1 className="text-3xl tabular-nums">
          {progress.available
            ? say(targetText(goal, display))
            : say({ key: "modules.goals.detail.unavailable" })}
        </h1>
      </div>
      {progress.available ? (
        <>
          <GoalTiles goal={goal} progress={progress} display={display} timeZone={prefs.timeZone} />
          {progress.current !== null && (
            <GoalChart goal={goal} latest={progress.current} display={display} prefs={prefs} />
          )}
        </>
      ) : (
        <p className="border-border bg-surface text-text-muted rounded-lg border px-5 py-4">
          {say({ key: "modules.goals.unavailable" })}
        </p>
      )}
      <GoalTimeline events={events} display={display} timeZone={prefs.timeZone} />
    </div>
  );
}
