import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";

// Keyed by capability id, as the shell's reads of the same capabilities are, so a change here
// refreshes the greeting and the user menu too.

export type Account = Capabilities["system.account.getAccount"]["output"];
export type PersonalDetails = Capabilities["system.account.getPersonalDetails"]["output"];
export type Avatar = Capabilities["system.account.getAvatar"]["output"];

/** The user's username and email. */
export const accountQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getAccount"],
    queryFn: ({ signal }) => valueOf(client.invoke("system.account.getAccount", {}, { signal })),
  });

/**
 * The user's personal details and their version. Not retried: when the module is dark or the read
 * fails, the frame's full name and the greeting fall back at once.
 */
export const personalDetailsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getPersonalDetails"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.account.getPersonalDetails", {}, { signal })),
    retry: false,
  });

/**
 * The user's avatar choice, initials and picture. Not retried: when the module is dark or the read
 * fails, the avatar falls back to the neutral one at once.
 */
export const avatarQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getAvatar"],
    queryFn: ({ signal }) => valueOf(client.invoke("system.account.getAvatar", {}, { signal })),
    retry: false,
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
