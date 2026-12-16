import { queryOptions } from "@tanstack/react-query";
import { client, valueOf } from "./api.ts";

/**
 * The user's names, read through `system.account` (ADR 0011). Not retried: when the module is dark
 * or the read fails, what shows them falls back at once (the greeting to "Hello").
 */
export const personalDetailsQuery = () =>
  queryOptions({
    queryKey: ["system.account.getPersonalDetails"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("system.account.getPersonalDetails", {}, { signal })),
    retry: false,
  });
