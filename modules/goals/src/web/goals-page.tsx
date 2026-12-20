import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, formatDateAsOf, plainDateIn } from "@wellkin/core";
import {
  PageLoad,
  type PageQuery,
  SparklinePeriod,
  useClock,
  useDateAsOf,
  useText,
} from "@wellkin/core/web";
import { useSearchParams } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { type Goal, goalDisplay, type Metric as ListedMetric, type Prefs } from "./display.ts";
import { GoalRow, targetText } from "./goal-row.tsx";
import { goalsQuery, metricsQuery, prefsQuery } from "./goals-query.ts";
import { PAST_TAB, TAB_PARAM } from "./paths.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type Metric = Pick<ListedMetric, "id" | "name" | "dimension" | "canonicalUnit" | "precision">;

interface GoalsPageData {
  active: Goal[];
  past: Goal[];
  metrics: Map<string, Metric>;
  prefs: Prefs;
}

const Tab = { Active: "active", Past: PAST_TAB } as const;
type Tab = (typeof Tab)[keyof typeof Tab];

/**
 * Goals at `/goals`, a list and detail whose goals open on their own pages: the
 * Active list, or the Past one with `?tab=past`. The module's header holds the tabs and New goal.
 */
export function GoalsPage() {
  const client = useClient();
  const [search] = useSearchParams();
  const tab: Tab = search.get(TAB_PARAM) === Tab.Past ? Tab.Past : Tab.Active;
  const page = useQueries({
    queries: [
      goalsQuery(client, "active"),
      goalsQuery(client, "closed"),
      metricsQuery(client),
      prefsQuery(client),
    ],
    combine: ([active, past, metrics, prefs]): PageQuery<GoalsPageData> => {
      const all = [active, past, metrics, prefs];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      if (active.isSuccess && past.isSuccess && metrics.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: {
            active: active.data.items,
            past: past.data.items,
            metrics: new Map(metrics.data.items.map((metric) => [metric.id, metric])),
            prefs: prefs.data,
          },
          refetch,
        };
      }
      return { status: all.some((query) => query.isError) ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {(data) => (tab === Tab.Active ? <ActiveGoals {...data} /> : <PastGoals {...data} />)}
    </PageLoad>
  );
}

function ActiveGoals({ active, metrics, prefs }: GoalsPageData) {
  const text = useText();
  if (active.length === 0) {
    return (
      <p className="text-text-muted">
        {text({ key: "modules.goals.active.empty" } satisfies GoalsText)}
      </p>
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <SparklinePeriod />
      <ul className="flex flex-col gap-3">
        {active.map((goal) => {
          const metric = metrics.get(goal.metricId) ?? null;
          return (
            <li key={goal.id}>
              <GoalRow
                goal={goal}
                metric={metric}
                display={goalDisplay(goal, metric, prefs)}
                prefs={prefs}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Closed goals as a table: measurement, target, the period from start to closing, and the outcome as
 * a fact ("First met <date>" or "Not met before closing"), with the closing note if any.
 */
function PastGoals({ past, metrics, prefs }: GoalsPageData) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const date = useDateAsOf(prefs);
  const now = useClock().now();
  // A period within this year drops the year from both dates; one reaching into another year
  // writes it on both, so neither end reads as this year's.
  const yearOf = (instant: Date) => plainDateIn(instant, prefs.timeZone).slice(0, 4);
  const periodOf = (from: string, to: string | null) => {
    const ends = [new Date(from), new Date(to ?? from)] as const;
    const thisYear = ends.every((end) => yearOf(end) === yearOf(now));
    const write = (end: Date) =>
      thisYear ? formatDateAsOf(end, prefs, now) : formatDate(end, prefs);
    return { from: write(ends[0]), to: to === null ? "" : write(ends[1]) };
  };
  if (past.length === 0) {
    return <p className="text-text-muted">{say({ key: "modules.goals.past.empty" })}</p>;
  }
  const cell = "border-border border-b px-3 py-3 text-left align-top";
  return (
    <div className="max-w-4xl overflow-x-auto">
      <table className="w-full border-collapse">
        <caption className="sr-only">{say({ key: "modules.goals.past.caption" })}</caption>
        <thead>
          <tr className="text-text-muted text-sm">
            <th scope="col" className={cell}>
              {say({ key: "modules.goals.past.measurement" })}
            </th>
            <th scope="col" className={cell}>
              {say({ key: "modules.goals.past.target" })}
            </th>
            <th scope="col" className={cell}>
              {say({ key: "modules.goals.past.period" })}
            </th>
            <th scope="col" className={cell}>
              {say({ key: "modules.goals.past.outcome" })}
            </th>
          </tr>
        </thead>
        <tbody>
          {past.map((goal) => {
            const metric = metrics.get(goal.metricId) ?? null;
            return (
              <tr key={goal.id}>
                <th scope="row" className={`${cell} font-semibold`}>
                  {metric?.name ?? goal.metricId}
                </th>
                <td className={`${cell} tabular-nums`}>
                  {say(targetText(goal, goalDisplay(goal, metric, prefs)))}
                </td>
                <td className={`${cell} tabular-nums`}>
                  {say({
                    key: "modules.goals.past.periodRange",
                    values: periodOf(goal.createdAt, goal.closedAt),
                  })}
                </td>
                <td className={cell}>
                  <p>{say(outcomeText(goal, date))}</p>
                  {goal.closingNote !== null && (
                    <p className="text-text-muted text-sm">{goal.closingNote}</p>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Whether a closed goal was met before closing, as a fact. */
function outcomeText(goal: Goal, date: (instant: string) => string): GoalsText {
  if (!goal.progress.available) return { key: "modules.goals.past.unavailable" };
  if (goal.progress.firstMetAt === null) return { key: "modules.goals.past.notMet" };
  return { key: "modules.goals.past.firstMet", values: { date: date(goal.progress.firstMetAt) } };
}
