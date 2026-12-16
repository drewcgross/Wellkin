import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";

/** Every content owner with its entry count, live version and drafts. Administrators only. */
export const ownersQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["system.content.listOwners"],
    queryFn: ({ signal }) => valueOf(client.invoke("system.content.listOwners", {}, { signal })),
  });
