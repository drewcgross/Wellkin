import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { FailedResult, valueOf, type WellkinClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import type { Goal, Metric } from "./display.ts";

/** Refetches everything a changed goal can affect: Goals queries are keyed by capability id. */
export const invalidateGoals = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey: [id] }) => typeof id === "string" && id.startsWith("modules.goals."),
  });

// A page holds every active goal (at most one per metric) and the newest closed ones.
export const GOALS_PAGE_LIMIT = 100;

/** The first page of the user's goals in `state`, newest first. */
export const goalsQuery = (client: WellkinClient, state: Goal["state"]) =>
  queryOptions({
    queryKey: ["modules.goals.listGoals", { state }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke("modules.goals.listGoals", { state, limit: GOALS_PAGE_LIMIT }, { signal }),
      ),
  });

/** One of the user's goals, with its progress and version. */
export const goalQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.goals.getGoal", { id }],
    queryFn: ({ signal }) => valueOf(client.invoke("modules.goals.getGoal", { id }, { signal })),
  });

/**
 * The metric's latest value, read through the values capability `core.metrics.list` names for
 * it, so Goals never knows which module offers it. Null when it has none, or when its module has
 * gone dark since the metric was listed. Keyed by that capability's id, so a changed reading in
 * the module that owns it refreshes this too.
 */
export const latestValueQuery = (client: WellkinClient, metric: Pick<Metric, "id" | "values">) =>
  queryOptions({
    queryKey: [metric.values, { metricId: metric.id, last: 1 }],
    queryFn: async ({ signal }) => {
      const input = { metricId: metric.id, last: 1 };
      const result = await client.invokeMetricValues(metric.values, input, { signal });
      if (result.ok) return result.value.at(-1) ?? null;
      if (result.error.code === ErrorCode.Unavailable) return null;
      throw new FailedResult(result.error);
    },
  });

/** The goal's metric values since it started: its sparkline. */
export const goalValuesQuery = (client: WellkinClient, goal: Pick<Goal, "id" | "createdAt">) =>
  queryOptions({
    queryKey: ["modules.goals.goalValues", { id: goal.id, from: goal.createdAt }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke(
          "modules.goals.goalValues",
          { id: goal.id, from: goal.createdAt },
          { signal },
        ),
      ),
  });

/** How the goal evolved, newest first: its timeline. */
export const goalHistoryQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.goals.goalHistory", { id }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.goals.goalHistory", { id }, { signal })),
  });

/** The goal's metric values from `from` (all of them when undefined): its chart's range. */
export const goalValuesFromQuery = (client: WellkinClient, id: string, from: string | undefined) =>
  queryOptions({
    queryKey: ["modules.goals.goalValues", { id, from }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke(
          "modules.goals.goalValues",
          { id, ...(from === undefined ? {} : { from }) },
          { signal },
        ),
      ),
  });

/** Every metric's display name, dimension and precision. */
export const metricsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["core.metrics.list"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.metrics.list", {}, { signal })),
  });

/** The user's unit system and timezone; the same cache entry the app's settings use. */
export const prefsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["core.prefs.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.prefs.get", {}, { signal })),
  });
