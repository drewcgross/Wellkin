import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";

/** The measures query's key, invalidated when the user makes or edits a custom measure. */
export const MEASURES_KEY = ["modules.biometrics.listMeasures"];

export const measuresQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: MEASURES_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.biometrics.listMeasures", {}, { signal })),
  });
