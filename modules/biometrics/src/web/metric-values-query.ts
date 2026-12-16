import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { Measurement } from "./display.ts";

/**
 * A measurement's chart points from `from` (an ISO instant; omitted for All) onwards. Open-ended, so
 * a reading logged after the window was computed still shows. Keyed by its capability id, so
 * `invalidateReadings` refreshes it when a reading is logged, edited or deleted. Keyed by the
 * measurement's current definition too: points are in its unit, so a new definition's chart never
 * draws the old one's points.
 */
export const metricValuesQuery = (
  client: WellkinClient,
  { id: measurement, definition }: Pick<Measurement, "id" | "definition">,
  from: string | undefined,
) =>
  queryOptions({
    queryKey: ["modules.biometrics.metricValues", { measurement, definition, from }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke(
          "modules.biometrics.metricValues",
          {
            metricId: `modules.biometrics.${measurement}`,
            ...(from === undefined ? {} : { from }),
          },
          { signal },
        ),
      ),
  });
