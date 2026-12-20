import { infiniteQueryOptions, type QueryClient, queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";
import type { RecordedMeasurement } from "./display.ts";
import { fetchDays, type ReadingsRequest } from "./reading-days.ts";

/** Every cached `listReadings` page starts with this key. */
export const READINGS_KEY = "modules.biometrics.listReadings";

/**
 * Refetches everything a changed reading can affect: every Biometrics query (lists, latest value,
 * charts) is keyed by its capability id, so a logged, edited or deleted reading refreshes them all.
 */
export const invalidateReadings = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey: [id] }) =>
      typeof id === "string" && id.startsWith("modules.biometrics."),
  });

/** How many readings the latest reading's request asks for: the one, alone. */
export const LATEST_READING_LIMIT = 1;

/** The measurement's latest reading, or `null` before the first one is logged. */
export const latestReadingQuery = (client: WellkinClient, measurement: RecordedMeasurement["id"]) =>
  queryOptions({
    queryKey: [READINGS_KEY, { measurement, limit: LATEST_READING_LIMIT }],
    queryFn: async ({ signal }) => {
      const page = await valueOf(
        client.invoke(
          "modules.biometrics.listReadings",
          { measurement, limit: LATEST_READING_LIMIT },
          { signal },
        ),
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

// About a screenful of readings per page; a page is then extended to the end of its oldest day.
const DAYS_PAGE_LIMIT = 50;

/** The measurement's readings a page of whole days (in `timeZone`) at a time, newest first. */
export const readingDaysQuery = (
  client: WellkinClient,
  measurement: RecordedMeasurement["id"],
  timeZone: string,
) =>
  infiniteQueryOptions({
    queryKey: [READINGS_KEY, { measurement, byDay: true, timeZone }],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      fetchDays(
        (request: ReadingsRequest) =>
          valueOf(
            client.invoke(
              "modules.biometrics.listReadings",
              { measurement, ...request },
              { signal },
            ),
          ),
        { timeZone, limit: DAYS_PAGE_LIMIT, before: pageParam },
      ),
    getNextPageParam: (page) => page.before,
  });
