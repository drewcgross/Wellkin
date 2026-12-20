import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  type DateDisplay,
  type DescriptorOf,
  instantAt,
  type QuantityDisplay,
  showsTrend,
  sparklineWindow,
} from "@wellkin/core";
import { Sparkline, useClock, useDateAsOf, useText } from "@wellkin/core/web";
import { ChevronRight, CircleCheck } from "lucide-react";
import { Link } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { chartScale, type Goal, type GoalMetric, type Prefs } from "./display.ts";
import { goalValuesFromQuery } from "./goals-query.ts";
import { goalPath } from "./paths.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

export interface GoalRowProps {
  goal: Goal;
  /** The goal's metric, or `null` while no module offers it. */
  metric: Pick<GoalMetric, "name"> | null;
  display: QuantityDisplay;
  prefs: Prefs;
}

/** "At or below 82.0 kg", in the user's unit. */
export function targetText(goal: Goal, display: QuantityDisplay): GoalsText {
  return {
    key: `modules.goals.target.${goal.direction}`,
    values: { value: display.format(goal.target) },
  };
}

/**
 * "By Mar 31", "Deadline passed, Mar 31" or "No deadline": the date written by `date`, from
 * `useDateAsOf`, so a deadline in another year keeps its year ("By Mar 31, 2027").
 */
export function deadlineText(
  goal: Goal,
  prefs: DateDisplay,
  date: (instant: Date) => string,
): GoalsText {
  if (goal.deadline === null) return { key: "modules.goals.deadline.none" };
  return {
    key: goal.deadlinePassed ? "modules.goals.deadline.passed" : "modules.goals.deadline.by",
    values: { date: date(instantAt(goal.deadline, null, prefs.timeZone)) },
  };
}

/**
 * An active goal's card: the measurement, the target, the deadline fact, a sparkline of the last
 * 3 months, the current value and what remains or "Target met". Facts only: no percentages and no
 * projections. While the metric's module is unavailable, the card says so and shows the goal as set.
 *
 * The whole card is one link to the goal's page, as a Biometrics measurement card is, with a chevron
 * saying so. Its columns are fixed widths, so the sparkline and current value line up from card to
 * card whatever the measurement's name or target; on a narrow screen they stack.
 */
export function GoalRow({ goal, metric, display, prefs }: GoalRowProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const date = useDateAsOf(prefs);
  const { progress } = goal;
  const name = metric?.name ?? goal.metricId;

  return (
    <article aria-label={name}>
      {/* On hover its muted text turns full strength: the tint leaves it short of 4.5:1. */}
      <Link
        to={goalPath(goal.id)}
        className="card text-text hover:bg-selected/50 group flex items-center gap-4 p-5 no-underline"
      >
        <div className="grid min-w-0 grow items-center gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_7.5rem_18rem]">
          <div className="flex flex-col gap-1">
            <h2 className="text-text-strong text-lg font-semibold">{name}</h2>
            <p className="tabular-nums">{say(targetText(goal, display))}</p>
            <p className="text-text-muted group-hover:text-text text-sm">
              {say(deadlineText(goal, prefs, date))}
            </p>
          </div>
          {progress.available ? (
            <>
              <GoalSparkline goal={goal} display={display} timeZone={prefs.timeZone} />
              <div className="flex flex-col gap-1 tabular-nums">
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
                {progress.met ? (
                  <p className="text-success flex items-center gap-1 font-semibold">
                    <CircleCheck aria-hidden className="size-4 shrink-0" />
                    {progress.firstMetAt === null
                      ? say({ key: "modules.goals.met" })
                      : say({
                          key: "modules.goals.metOn",
                          values: { date: date(progress.firstMetAt) },
                        })}
                  </p>
                ) : (
                  <>
                    {progress.remaining !== null && (
                      <p className="font-semibold">
                        {say({
                          key: "modules.goals.remaining",
                          values: { value: display.format(progress.remaining) },
                        })}
                      </p>
                    )}
                    {/* Met earlier but not now: said, so it isn't read as never met or met now. */}
                    {progress.firstMetAt !== null && (
                      <p className="text-text-muted group-hover:text-text text-sm">
                        {say({
                          key: "modules.goals.metBefore",
                          values: { date: date(progress.firstMetAt) },
                        })}
                      </p>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <p className="text-text-muted group-hover:text-text sm:col-span-2">
              {say({ key: "modules.goals.unavailable" })}
            </p>
          )}
        </div>
        <ChevronRight aria-hidden className="text-primary size-5 shrink-0" />
      </Link>
    </article>
  );
}

/**
 * Core's sparkline over the goal's metric values in the last 3 months, the period every sparkline
 * covers, so it reads as a measurement card's does: filling its column, a dot on its latest point,
 * and only once the window holds enough values to show a trend (`showsTrend`).
 */
function GoalSparkline({
  goal,
  display,
  timeZone,
}: {
  goal: Goal;
  display: QuantityDisplay;
  timeZone: string;
}) {
  // Starts at the start of the user's day, so the query key is stable through the day.
  const window = sparklineWindow(useClock().now(), timeZone);
  const values = useQuery(goalValuesFromQuery(useClient(), goal.id, window.from.toISOString()));
  // Decorative: loading, failing or too few values draws nothing, the card's text carries the
  // facts. The cell stays, so the columns line up either way.
  if (!values.data || !showsTrend(values.data.length)) return <span className="hidden sm:block" />;
  return (
    <span data-testid="goal-sparkline" className="block w-full max-w-40">
      <Sparkline points={values.data} scale={chartScale(display)} fill {...window} />
    </span>
  );
}
