import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, type QuantityDisplay } from "@wellkin/core";
import {
  ActionMenu,
  BackLink,
  ButtonLink,
  PageLoad,
  type PageQuery,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { useParams } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { CloseGoalDialog } from "./close-goal-dialog.tsx";
import { type Goal, type GoalMetric, goalDisplay, type Prefs } from "./display.ts";
import { GoalChart } from "./goal-chart.tsx";
import { targetText } from "./goal-row.tsx";
import { GoalTiles } from "./goal-tiles.tsx";
import { GoalTimeline } from "./goal-timeline.tsx";
import { goalHistoryQuery, goalQuery, metricsQuery, prefsQuery } from "./goals-query.ts";
import { editGoalPath, GOALS_PATH, PAST_GOALS_PATH } from "./paths.ts";
import { GoalState } from "../goal-terms.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type Events = Parameters<typeof GoalTimeline>[0]["events"];

interface GoalDetailData {
  goal: Goal;
  metric: Pick<GoalMetric, "name"> | null;
  display: QuantityDisplay;
  events: Events;
  prefs: Prefs;
}

/**
 * One goal at `/goals/:id`, a list item's own page under the tab it is listed
 * in, with a way back to that list: its target, the tiles, the 3M-default chart against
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
  const measurement = metric?.name ?? goal.metricId;
  const closed = goal.state === GoalState.Closed;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <BackLink
          back={{
            to: closed ? PAST_GOALS_PATH : GOALS_PATH,
            label: { key: "modules.goals.name" } satisfies GoalsText,
          }}
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-text-muted text-sm font-semibold tracking-wide uppercase">
              {say({ key: `modules.goals.detail.eyebrow.${goal.state}`, values: { measurement } })}
            </p>
            <h2 className="text-3xl tabular-nums">
              {progress.available
                ? say(targetText(goal, display))
                : say({ key: "modules.goals.detail.unavailable" })}
            </h2>
          </div>
          {/* Closed goals are read-only; so is a goal while its metric's module is unavailable. */}
          {!closed && progress.available && <GoalActions goal={goal} measurement={measurement} />}
        </div>
      </div>
      {goal.closingNote !== null && (
        <p className="border-border bg-surface rounded-lg border px-5 py-4">
          {say({ key: "modules.goals.detail.closingNote", values: { note: goal.closingNote } })}
        </p>
      )}
      {progress.available ? (
        <>
          <GoalTiles goal={goal} progress={progress} display={display} prefs={prefs} />
          {progress.current !== null && (
            <GoalChart goal={goal} latest={progress.current} display={display} prefs={prefs} />
          )}
        </>
      ) : (
        <p className="border-border bg-surface text-text-muted rounded-lg border px-5 py-4">
          {say({ key: "modules.goals.unavailable" })}
        </p>
      )}
      <GoalTimeline events={events} display={display} prefs={prefs} />
    </div>
  );
}

/**
 * What the user can do with an active goal: Edit beside the heading, the page's own action, and
 * Close goal behind the goal's ⋯ menu, with less emphasis, as it can't be undone. Edit returns here.
 */
function GoalActions({ goal, measurement }: { goal: Goal; measurement: string }) {
  const text = useText();
  const startHere = useStartTaskHere({ key: "modules.goals.edit.back" } satisfies GoalsText);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <ButtonLink to={editGoalPath(goal.id)} state={startHere} variant="secondary">
        <Pencil aria-hidden className="size-5" />
        {text({ key: "modules.goals.detail.edit" } satisfies GoalsText)}
      </ButtonLink>
      <ActionMenu
        ref={menuButton}
        label={{ key: "modules.goals.detail.actions", values: { measurement } } satisfies GoalsText}
        items={[
          {
            label: { key: "modules.goals.close.action" } satisfies GoalsText,
            onSelect: () => setClosing(true),
          },
        ]}
      />
      <CloseGoalDialog
        goal={goal}
        open={closing}
        onOpenChange={setClosing}
        returnFocusTo={menuButton}
      />
    </div>
  );
}
