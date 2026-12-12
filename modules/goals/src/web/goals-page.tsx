import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, Dimension, dimensionOf, formatDate } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { type Goal, type GoalMetric, metricDisplay, type Prefs } from "./display.ts";
import { GoalRow, targetText } from "./goal-row.tsx";
import { goalsQuery, metricsQuery, prefsQuery } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type Metric = Pick<GoalMetric, "id" | "name" | "dimension" | "precision">;

interface GoalsPageData {
  active: Goal[];
  past: Goal[];
  metrics: Map<string, Metric>;
  prefs: Prefs;
}

const Tab = { Active: "active", Past: "past" } as const;
type Tab = (typeof Tab)[keyof typeof Tab];

/**
 * Goals at `/goals` (spec #21 "Goals"): Active and Past tabs with their counts, the tab in the URL
 * (`?tab=past`), and a link to set a new goal.
 */
export function GoalsPage() {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const client = useClient();
  const [search] = useSearchParams();
  const tab: Tab = search.get("tab") === Tab.Past ? Tab.Past : Tab.Active;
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
      {(data) => (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl">{say({ key: "modules.goals.name" })}</h1>
            <Link
              to="/goals/new"
              className="bg-primary text-on-primary hover:bg-primary-hover inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold no-underline"
            >
              <Plus aria-hidden className="size-5" />
              {say({ key: "modules.goals.newGoal" })}
            </Link>
          </div>
          <nav aria-label={say({ key: "modules.goals.lists" })}>
            <ul className="border-border flex gap-2 border-b">
              <TabLink to="/goals" current={tab === Tab.Active}>
                {say({
                  key: "modules.goals.tab.active",
                  values: { count: String(data.active.length) },
                })}
              </TabLink>
              <TabLink to="/goals?tab=past" current={tab === Tab.Past}>
                {say({
                  key: "modules.goals.tab.past",
                  values: { count: String(data.past.length) },
                })}
              </TabLink>
            </ul>
          </nav>
          {tab === Tab.Active ? <ActiveGoals {...data} /> : <PastGoals {...data} />}
        </div>
      )}
    </PageLoad>
  );
}

function TabLink({ to, current, children }: { to: string; current: boolean; children: string }) {
  return (
    <li>
      {/* Current is a bar and bold text, never colour alone (aria-current too). */}
      <Link
        to={to}
        aria-current={current ? "page" : undefined}
        className={`text-text -mb-px inline-flex min-h-11 items-center border-b-4 px-3 no-underline ${current ? "border-primary font-bold" : "border-transparent"}`}
      >
        {children}
      </Link>
    </li>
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
    <ul className="flex flex-col gap-3">
      {active.map((goal) => {
        const metric = metrics.get(goal.metricId) ?? null;
        return (
          <li key={goal.id}>
            <GoalRow
              goal={goal}
              metric={metric}
              display={displayOf(goal, metric, prefs)}
              prefs={prefs}
            />
          </li>
        );
      })}
    </ul>
  );
}

function PastGoals({ past, metrics, prefs }: GoalsPageData) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  if (past.length === 0) {
    return <p className="text-text-muted">{say({ key: "modules.goals.past.empty" })}</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {past.map((goal) => {
        const metric = metrics.get(goal.metricId) ?? null;
        return (
          <li
            key={goal.id}
            className="border-border bg-surface flex flex-col gap-1 rounded-lg border p-5"
          >
            <h2 className="text-lg font-semibold">{metric?.name ?? goal.metricId}</h2>
            <p className="tabular-nums">{say(targetText(goal, displayOf(goal, metric, prefs)))}</p>
            {goal.closedAt !== null && (
              <p className="text-text-muted text-sm">
                {say({
                  key: "modules.goals.past.closed",
                  values: { date: formatDate(new Date(goal.closedAt), prefs.timeZone) },
                })}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// While no module offers a goal's metric, its target shows in the user's unit of the target's
// dimension (a target's unit is always one the units library knows).
function displayOf(goal: Goal, metric: Metric | null, prefs: Prefs) {
  const dimension = metric?.dimension ?? dimensionOf(goal.target.unit) ?? Dimension.Percent;
  return metricDisplay({ dimension, precision: metric?.precision ?? {} }, prefs.unitSystem);
}
