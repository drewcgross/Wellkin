import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";

export type Recording =
  Capabilities["modules.biometrics.listRecordings"]["output"]["items"][number];

// About a screenful of recordings per page.
const RECORDINGS_PAGE_LIMIT = 20;

/**
 * The user's recordings a page at a time, newest collected first. Keyed by its capability id, so
 * `invalidateReadings` refreshes it after any change to a reading or recording.
 */
export const recordingsQuery = (client: WellkinClient) =>
  infiniteQueryOptions({
    queryKey: ["modules.biometrics.listRecordings", { limit: RECORDINGS_PAGE_LIMIT }],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      valueOf(
        client.invoke(
          "modules.biometrics.listRecordings",
          { limit: RECORDINGS_PAGE_LIMIT, ...(pageParam === null ? {} : { cursor: pageParam }) },
          { signal },
        ),
      ),
    getNextPageParam: (page) => page.nextCursor,
  });

// Enough to find something just recorded, without crowding Overview.
const RECENT_RECORDINGS_LIMIT = 5;

/** The user's few newest recordings, for Overview; refreshed by `invalidateReadings` too. */
export const recentRecordingsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.biometrics.listRecordings", { limit: RECENT_RECORDINGS_LIMIT }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke(
          "modules.biometrics.listRecordings",
          { limit: RECENT_RECORDINGS_LIMIT },
          { signal },
        ),
      ),
  });
