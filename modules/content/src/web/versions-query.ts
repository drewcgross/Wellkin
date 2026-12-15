import { infiniteQueryOptions, type QueryClient } from "@tanstack/react-query";
import { FailedResult, valueOf, type WellkinClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import type { VersionState } from "../version-terms.ts";

/** One content version as the Content Studio lists it. */
export interface Version {
  id: string;
  owner: string;
  number: number;
  description: string | null;
  state: VersionState;
}

/** `owner`'s versions a page at a time, newest number first. */
export const versionsQuery = (client: WellkinClient, owner: string) =>
  infiniteQueryOptions({
    queryKey: ["system.content.listVersions", { owner }],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      valueOf(
        client.invoke(
          "system.content.listVersions",
          pageParam === null ? { owner } : { owner, cursor: pageParam },
          { signal },
        ),
      ),
    getNextPageParam: (page) => page.nextCursor,
  });

/**
 * Refetches everything a changed version can affect: every Content Studio query is keyed by its
 * capability id, so the owners overview's draft counts refresh with the versions list.
 */
export const invalidateContent = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey: [id] }) => typeof id === "string" && id.startsWith("system.content."),
  });

/** The failed change's Result code; anything that is not a Result is `internal`. */
export function failureCode(error: Error): ErrorCode {
  return error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
}
