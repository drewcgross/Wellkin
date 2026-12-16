import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";

/** The measurements query's key, invalidated when the user makes or edits a custom measurement. */
export const MEASUREMENTS_KEY = ["modules.biometrics.listMeasurements"];

export const measurementsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: MEASUREMENTS_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.biometrics.listMeasurements", {}, { signal })),
  });
