import { useSuspenseQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, formatDateAsOf, type QuantityDisplay } from "@wellkin/core";
import {
  DashboardCardEmpty,
  DashboardCardRow,
  DashboardCardRows,
  useClock,
  useText,
} from "@wellkin/core/web";
import { CircleCheck } from "lucide-react";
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
  // Dates in this year drop the year, as Biometrics' card shows them (COPY_VOICE.md).
  const now = useClock().now();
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
    <DashboardCardRows>
      {active.items.map((goal) => {
        const metric = metricsById.get(goal.metricId) ?? null;
        const display = goalDisplay(goal, metric, prefs);
        return (
          <DashboardCardRow
            key={goal.id}
            to={goalPath(goal.id)}
            title={metric?.name ?? goal.metricId}
            detail={`${text(targetText(goal, display))} · ${text(deadlineText(goal, prefs, now))}`}
          >
            <GoalProgress goal={goal} display={display} prefs={prefs} now={now} />
          </DashboardCardRow>
        );
      })}
    </DashboardCardRows>
  );
}

/** The goal's current value and what remains or "Target met"; or that its metric is unavailable. */
function GoalProgress({
  goal,
  display,
  prefs,
  now,
}: {
  goal: Goal;
  display: QuantityDisplay;
  prefs: Prefs;
  now: Date;
}) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const { progress } = goal;
  if (!progress.available) {
    return <span className="text-text-muted">{say({ key: "modules.goals.unavailable" })}</span>;
  }
  // The row stacks these and sets their size; they read as one summary.
  return (
    <>
      <span>
        {progress.current === null
          ? say({ key: "modules.goals.current.none" })
          : say({
              key: "modules.goals.current",
              values: {
                value: display.format(progress.current.value),
                date: formatDateAsOf(new Date(progress.current.takenAt), prefs, now),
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
    </>
  );
}
