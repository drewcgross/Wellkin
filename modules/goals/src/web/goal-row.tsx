import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, instantAt, systemClock } from "@wellkin/core";
import { Sparkline, useText } from "@wellkin/core/web";
import type { GoalsMessages } from "../../messages.ts";
import type { Goal, GoalMetric, MetricDisplay, Prefs } from "./display.ts";
import { goalValuesQuery } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

export interface GoalRowProps {
  goal: Goal;
  /** The goal's metric, or `null` while no module offers it. */
  metric: Pick<GoalMetric, "name"> | null;
  display: MetricDisplay;
  prefs: Prefs;
}

/** "At or below 82.0 kg", in the user's unit. */
export function targetText(goal: Goal, display: MetricDisplay): GoalsText {
  return {
    key: `modules.goals.target.${goal.direction}`,
    values: { value: display.format(goal.target) },
  };
}

/** "By Mar 31, 2026", "Deadline passed, Mar 31, 2026" or "No deadline". */
export function deadlineText(goal: Goal, timeZone: string): GoalsText {
  if (goal.deadline === null) return { key: "modules.goals.deadline.none" };
  const date = formatDate(instantAt(goal.deadline, null, timeZone), timeZone);
  return {
    key: goal.deadlinePassed ? "modules.goals.deadline.passed" : "modules.goals.deadline.by",
    values: { date },
  };
}

/**
 * An active goal's row: the measure, the target, the deadline fact, a sparkline since the goal
 * started, the current value and what remains or "Target met". Facts only: no percentages and no
 * projections. While the metric's module is unavailable, the row says so and shows the goal as set.
 */
export function GoalRow({ goal, metric, display, prefs }: GoalRowProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const date = (instant: string) => formatDate(new Date(instant), prefs.timeZone);
  const { progress } = goal;

  return (
    <article
      aria-label={metric?.name ?? goal.metricId}
      className="border-border bg-surface flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border p-5"
    >
      <div className="flex min-w-48 flex-1 flex-col gap-1">
        <h2 className="text-lg font-semibold">{metric?.name ?? goal.metricId}</h2>
        <p className="tabular-nums">{say(targetText(goal, display))}</p>
        <p className="text-text-muted text-sm">{say(deadlineText(goal, prefs.timeZone))}</p>
      </div>
      {progress.available ? (
        <>
          <GoalSparkline goal={goal} display={display} />
          <div className="flex min-w-48 flex-col gap-1 tabular-nums">
            <p>
              {progress.current === null
                ? say({ key: "modules.goals.current.none" })
                : say({
                    key: "modules.goals.current",
                    values: {
                      value: display.format(progress.current.value),
                      date: date(progress.current.takenAt),
                    },
                  })}
            </p>
            {progress.met && progress.firstMetAt !== null && (
              <p className="text-success font-semibold">
                {say({ key: "modules.goals.metOn", values: { date: date(progress.firstMetAt) } })}
              </p>
            )}
            {progress.met && progress.firstMetAt === null && (
              <p className="text-success font-semibold">{say({ key: "modules.goals.met" })}</p>
            )}
            {!progress.met && progress.remaining !== null && (
              <p className="font-semibold">
                {say({
                  key: "modules.goals.remaining",
                  values: { value: display.format(progress.remaining) },
                })}
              </p>
            )}
          </div>
        </>
      ) : (
        <p className="text-text-muted">{say({ key: "modules.goals.unavailable" })}</p>
      )}
    </article>
  );
}

// The smallest y span, in display steps, so day-to-day noise is not drawn as a trend.
const MIN_SPAN_STEPS = 10;

/** Core's sparkline over the goal's metric values since it started, up to now. */
function GoalSparkline({ goal, display }: { goal: Goal; display: MetricDisplay }) {
  const values = useQuery(goalValuesQuery(useClient(), goal));
  // Decorative: loading, failing or no values draws nothing, the row's text carries the facts.
  if (!values.data?.length) return null;
  return (
    <span data-testid="goal-sparkline" className="contents">
      <Sparkline
        points={values.data}
        scale={{
          unit: display.unit,
          step: display.step,
          minSpan: { value: display.step * MIN_SPAN_STEPS, unit: display.unit },
        }}
        from={new Date(goal.createdAt)}
        to={systemClock.now()}
      />
    </span>
  );
}
