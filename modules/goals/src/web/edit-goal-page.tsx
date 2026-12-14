import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, quantityDisplay } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Link, useParams } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { GoalState } from "../goal-terms.ts";
import { type Goal, isQuantityMetric, type Prefs, type QuantityMetric } from "./display.ts";
import { EditGoalForm } from "./edit-goal-form.tsx";
import { goalQuery, metricsQuery, prefsQuery } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

interface EditGoalData {
  goal: Goal;
  metric: QuantityMetric | null;
  prefs: Prefs;
}

/**
 * Edit goal at `/goals/:id/edit` (spec #21 stories 71-73): the target and deadline of an active
 * goal, and closing it. A closed goal, or one whose metric is unavailable, is read-only.
 */
export function EditGoalPage() {
  const client = useClient();
  const id = useParams().id ?? "";
  const page = useQueries({
    queries: [goalQuery(client, id), metricsQuery(client), prefsQuery(client)],
    combine: ([goal, metrics, prefs]): PageQuery<EditGoalData> => {
      const all = [goal, metrics, prefs];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      if (goal.isSuccess && metrics.isSuccess && prefs.isSuccess) {
        // A goal is never on a scale metric, so its metric listed as one is not the goal's.
        const metric = metrics.data.items
          .filter(isQuantityMetric)
          .find(({ id: metricId }) => metricId === goal.data.metricId);
        return {
          status: "success",
          data: { goal: goal.data, metric: metric ?? null, prefs: prefs.data },
          refetch,
        };
      }
      return { status: all.some((query) => query.isError) ? "error" : "pending", refetch };
    },
  });
  return <PageLoad query={page}>{(data) => <EditGoal {...data} />}</PageLoad>;
}

function EditGoal({ goal, metric, prefs }: EditGoalData) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const readOnly: GoalsText | null =
    goal.state === GoalState.Closed
      ? { key: "modules.goals.edit.closedReadOnly" }
      : !goal.progress.available || metric === null
        ? { key: "modules.goals.unavailable" }
        : null;
  if (readOnly !== null || metric === null) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="text-3xl">{say({ key: "modules.goals.edit.title" })}</h1>
        <p>{say(readOnly ?? { key: "modules.goals.unavailable" })}</p>
        <Link to={`/goals/${goal.id}`} className="font-semibold">
          {say({ key: "modules.goals.edit.back" })}
        </Link>
      </div>
    );
  }
  return (
    // A reloaded goal (another version) opens a fresh form from it.
    <EditGoalForm
      key={goal.version}
      goal={goal}
      metric={metric}
      display={quantityDisplay(metric, prefs.unitSystem)}
      prefs={prefs}
    />
  );
}
