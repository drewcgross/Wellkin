import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { Measure } from "./display.ts";
import { READINGS_KEY } from "./readings-query.ts";

/**
 * A measure's chart points from `from` (an ISO instant; omitted for All) onwards. Open-ended, so
 * a reading logged after the window was computed still shows. Keyed under `READINGS_KEY`, so a
 * new reading refreshes the chart with the readings it invalidates.
 */
export const metricValuesQuery = (
  client: WellkinClient,
  measure: Measure["id"],
  from: string | undefined,
) =>
  queryOptions({
    queryKey: [READINGS_KEY, "metricValues", { measure, from }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke(
          "modules.biometrics.metricValues",
          { metricId: `modules.biometrics.${measure}`, ...(from === undefined ? {} : { from }) },
          { signal },
        ),
      ),
  });
