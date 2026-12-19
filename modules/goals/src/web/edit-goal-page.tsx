import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { convertible, type DescriptorOf, ErrorCode, quantityDisplay } from "@wellkin/core";
import { errorToastText, PageLoad, type PageQuery, toast, useTaskOrigin } from "@wellkin/core/web";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { GoalState } from "../goal-terms.ts";
import { type Goal, type Metric, type Prefs } from "./display.ts";
import { EditGoalForm } from "./edit-goal-form.tsx";
import { failureCode } from "./goal-change.ts";
import { goalQuery, invalidateGoals, metricsQuery, prefsQuery } from "./goals-query.ts";
import { GOALS_PATH, goalPath } from "./paths.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

interface EditGoalData {
  goal: Goal;
  metric: Metric | null;
  prefs: Prefs;
}

/**
 * The goal's metric, when its values can be compared with the target. One that can't (say, now a
 * scale) is not the goal's: its progress is unavailable, and the goal can't be edited.
 */
const metricOf = (goal: Goal, metrics: readonly Metric[]) =>
  metrics.find(
    ({ id, canonicalUnit }) => id === goal.metricId && convertible(goal.target.unit, canonicalUnit),
  ) ?? null;

/**
 * Edit goal at `/goals/:id/edit`, a focused task: the target and deadline
 * of an active goal. Cancel returns where it was started, the goal's page by default, and so does
 * saving. A closed goal, or one whose metric is unavailable, can't be edited: the page leaves for
 * Goals and says why.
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
        return {
          status: "success",
          data: {
            goal: goal.data,
            metric: metricOf(goal.data, metrics.data.items),
            prefs: prefs.data,
          },
          refetch,
        };
      }
      return { status: all.some((query) => query.isError) ? "error" : "pending", refetch };
    },
  });
  // Keyed by goal, so opening another goal's editor starts from that goal.
  return <PageLoad query={page}>{(data) => <EditGoal key={data.goal.id} {...data} />}</PageLoad>;
}

/**
 * The goal as the form opened it. A newer version loaded meanwhile, such as on returning to the
 * window, never replaces what the user is typing: saving finds the change and offers Reload,
 * which brings the form up to the goal as it is now, keeping what the user typed.
 */
function EditGoal(latest: EditGoalData) {
  const client = useClient();
  const queryClient = useQueryClient();
  const [shown, setShown] = useState(latest);
  const back = useTaskOrigin({
    to: goalPath(shown.goal.id),
    label: { key: "modules.goals.edit.back" } satisfies GoalsText,
  });
  const reload = async (): Promise<void> => {
    try {
      // Refetches the goal along with the lists it appears in; the read below is then fresh.
      await invalidateGoals(queryClient);
      const [goal, metrics] = await Promise.all([
        queryClient.fetchQuery(goalQuery(client, shown.goal.id)),
        queryClient.fetchQuery({ ...metricsQuery(client), staleTime: 0 }),
      ]);
      setShown({ goal, metric: metricOf(goal, metrics.items), prefs: latest.prefs });
    } catch (error) {
      const code = error instanceof Error ? failureCode(error) : ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => void reload() });
    }
  };

  const { goal, metric, prefs } = shown;
  if (goal.state === GoalState.Closed) {
    return <LeaveForGoals reason={{ key: "modules.goals.edit.closedReadOnly" }} />;
  }
  if (!goal.progress.available || metric === null) {
    return <LeaveForGoals reason={{ key: "modules.goals.edit.unavailable" }} />;
  }
  return (
    <EditGoalForm
      goal={goal}
      metric={metric}
      display={quantityDisplay(metric, prefs.unitSystem)}
      prefs={prefs}
      back={back}
      onReload={() => void reload()}
    />
  );
}

/**
 * Leaves the editor of a goal that can't be edited for Goals, replacing it in history so Back
 * doesn't return to it, and says why in an error toast.
 */
function LeaveForGoals({ reason }: { reason: GoalsText }) {
  const navigate = useNavigate();
  // Development's StrictMode runs the effect twice; the toast shows once.
  const left = useRef(false);
  useEffect(() => {
    if (left.current) return;
    left.current = true;
    toast.error(reason);
    void navigate(GOALS_PATH, { replace: true });
  }, [navigate, reason]);
  return null;
}
