import { queryOptions } from "@tanstack/react-query";
import { client, valueOf } from "./api.ts";

export const currentUserQuery = () =>
  queryOptions({
    queryKey: ["core.user.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.user.get", {}, { signal })),
  });
