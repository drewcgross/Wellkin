import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";

type GoalPage = Capabilities["modules.goals.listGoals"]["output"];

/**
 * How many of the user's active goals use a measure's metric and are available now, so would
 * become unavailable if its definition changed (spec #51 story 21). Read through Goals' own
 * capability, matched on the metric id: Biometrics knows nothing of Goals beyond that.
 */
export const goalsUsingQuery = (client: WellkinClient, measure: string) =>
  queryOptions({
    queryKey: ["modules.goals.listGoals", { metricOf: measure }],
    queryFn: async ({ signal }) => {
      const metricId = `modules.biometrics.${measure}`;
      let count = 0;
      let cursor: string | null = null;
      do {
        const page: GoalPage = await valueOf(
          client.invoke(
            "modules.goals.listGoals",
            { state: "active", limit: 100, ...(cursor === null ? {} : { cursor }) },
            { signal },
          ),
        );
        count += page.items.filter(
          (goal) => goal.metricId === metricId && goal.progress.available,
        ).length;
        cursor = page.nextCursor;
      } while (cursor !== null);
      return count;
    },
  });
