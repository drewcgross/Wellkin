import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";

// Not retried: when the module is dark or a read fails, the avatar falls back to the neutral one
// at once.

/** The user's avatar choice and initials. */
export const avatarQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getAvatar"],
    queryFn: ({ signal }) => valueOf(client.invoke("system.account.getAvatar", {}, { signal })),
    retry: false,
  });

/** The user's names; the menu header shows the full name. Shares the greeting's cache entry. */
export const personalDetailsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.account.getPersonalDetails"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.account.getPersonalDetails", {}, { signal })),
    retry: false,
  });
