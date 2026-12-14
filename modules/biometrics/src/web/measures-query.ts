import { queryOptions } from "@tanstack/react-query";
import { valueOf, type WellkinClient } from "@wellkin/client";

export const measuresQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.biometrics.listMeasures"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.biometrics.listMeasures", {}, { signal })),
  });
