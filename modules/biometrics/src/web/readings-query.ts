import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { Measure } from "./display.ts";

/** Every cached `listReadings` page starts with this key; a new reading invalidates them all. */
export const READINGS_KEY = "modules.biometrics.listReadings";

/** The measure's latest reading (`limit: 1`), or `null` before the first one is logged. */
export const latestReadingQuery = (client: WellkinClient, measure: Measure["id"]) =>
  queryOptions({
    queryKey: [READINGS_KEY, { measure, limit: 1 }],
    queryFn: async ({ signal }) => {
      const page = await valueOf(
        client.invoke("modules.biometrics.listReadings", { measure, limit: 1 }, { signal }),
      );
      return page.items[0] ?? null;
    },
  });

/** The user's unit system and timezone; the same cache entry the app's settings use. */
export const prefsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["core.prefs.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.prefs.get", {}, { signal })),
  });
