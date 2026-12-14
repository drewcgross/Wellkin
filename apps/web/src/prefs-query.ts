import { queryOptions } from "@tanstack/react-query";
import { client, valueOf } from "./api.ts";

export const prefsQuery = () =>
  queryOptions({
    queryKey: ["core.prefs.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.prefs.get", {}, { signal })),
  });
