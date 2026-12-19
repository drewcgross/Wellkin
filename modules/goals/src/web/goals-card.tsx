import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, type QuantityDisplay } from "@wellkin/core";
import { DashboardCardEmpty, useText } from "@wellkin/core/web";
import { CircleCheck } from "lucide-react";
import { Link } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { type Goal, goalDisplay, type Prefs } from "./display.ts";
import { deadlineText, targetText } from "./goal-row.tsx";
import { goalsQuery, metricsQuery, prefsQuery } from "./goals-query.ts";
import { goalPath } from "./paths.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

/**
 * Goals on Home (spec #21 "Dashboard cards"): a row per active goal with its target, deadline fact,
 * current value and what remains or "Target met", linking to the goal. Facts only: no percentages
 * and no projections. A goal whose metric is unavailable gets an unavailable row. It suspends while
 * loading and throws a failed read, so core's frame shows the loading, error or unavailable state.
 */
export function GoalsCard(_props: { userId: string }) {
  const text = useText();
  const client = useClient();
  const [{ data: active }, { data: metrics }, { data: prefs }] = useSuspenseQueries({
    queries: [goalsQuery(client, "active"), metricsQuery(client), prefsQuery(client)],
  });

  if (active.items.length === 0) {
    return (
      <DashboardCardEmpty>
        {text({ key: "modules.goals.active.empty" } satisfies GoalsText)}
      </DashboardCardEmpty>
    );
  }
  const metricsById = new Map(metrics.items.map((metric) => [metric.id, metric]));
  return (
    <ul className="flex flex-col gap-1">
      {active.items.map((goal) => {
        const metric = metricsById.get(goal.metricId) ?? null;
        return (
          <li key={goal.id}>
            <Link
              to={goalPath(goal.id)}
              className="text-text hover:bg-selected/50 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md px-3 py-3 no-underline"
            >
              <span className="flex min-w-48 flex-1 flex-col">
                <span className="font-bold">{metric?.name ?? goal.metricId}</span>
                <span className="text-sm tabular-nums">
                  {text(targetText(goal, goalDisplay(goal, metric, prefs)))}
                  {" · "}
                  {text(deadlineText(goal, prefs))}
                </span>
              </span>
              <GoalProgress goal={goal} display={goalDisplay(goal, metric, prefs)} prefs={prefs} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The goal's current value and what remains or "Target met"; or that its metric is unavailable. */
function GoalProgress({
  goal,
  display,
  prefs,
}: {
  goal: Goal;
  display: QuantityDisplay;
  prefs: Prefs;
}) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const { progress } = goal;
  if (!progress.available) {
    return (
      <span className="text-text-muted text-sm">{say({ key: "modules.goals.unavailable" })}</span>
    );
  }
  return (
    <span className="flex flex-col text-sm tabular-nums sm:items-end">
      <span>
        {progress.current === null
          ? say({ key: "modules.goals.current.none" })
          : say({
              key: "modules.goals.current",
              values: {
                value: display.format(progress.current.value),
                date: formatDate(new Date(progress.current.takenAt), prefs),
              },
            })}
      </span>
      {progress.met && (
        <span className="text-success flex items-center gap-1 font-semibold">
          <CircleCheck aria-hidden className="size-4" />
          {say({ key: "modules.goals.met" })}
        </span>
      )}
      {!progress.met && progress.remaining !== null && (
        <span className="font-semibold">
          {say({
            key: "modules.goals.remaining",
            values: { value: display.format(progress.remaining) },
          })}
        </span>
      )}
    </span>
  );
}
