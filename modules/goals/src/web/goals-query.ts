import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { Goal } from "./display.ts";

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

/** Every metric a goal can be set on, with its latest value and active goal. */
export const goalMetricsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.goals.listGoalMetrics"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.goals.listGoalMetrics", {}, { signal })),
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
