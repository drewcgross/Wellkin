import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";

// Keyed by capability id, as the frame's reads of the same capabilities are, so a change here
// refreshes the greeting and the user menu too.

/** The user's username and email. */
export const accountQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getAccount"],
    queryFn: ({ signal }) => valueOf(client.invoke("system.account.getAccount", {}, { signal })),
  });

/** The user's personal details and their version. */
export const personalDetailsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getPersonalDetails"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.account.getPersonalDetails", {}, { signal })),
  });

/** The user's preferences: their timezone says which day today is, and so their age. */
export const prefsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["core.prefs.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.prefs.get", {}, { signal })),
  });

/** Refetches everything the module's data shapes: its queries are keyed by capability id. */
export const invalidateAccount = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey: [id] }) => typeof id === "string" && id.startsWith("system.account."),
  });
