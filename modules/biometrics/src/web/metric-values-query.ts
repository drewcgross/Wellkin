import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { Measure } from "./display.ts";

/**
 * A measure's chart points from `from` (an ISO instant; omitted for All) onwards. Open-ended, so
 * a reading logged after the window was computed still shows. Keyed by its capability id, so
 * `invalidateReadings` refreshes it when a reading is logged, edited or deleted.
 */
export const metricValuesQuery = (
  client: WellkinClient,
  measure: Measure["id"],
  from: string | undefined,
) =>
  queryOptions({
    queryKey: ["modules.biometrics.metricValues", { measure, from }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke(
          "modules.biometrics.metricValues",
          { metricId: `modules.biometrics.${measure}`, ...(from === undefined ? {} : { from }) },
          { signal },
        ),
      ),
  });
