import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { ChevronLeft } from "lucide-react";
import { Link } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingHistory } from "./recording-history.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/** Recording history at `/biometrics/recordings`. */
export function RecordingsPage() {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const page = useQueries({
    queries: [measuresQuery(client), prefsQuery(client)],
    combine: ([measures, prefs]): PageQuery<{
      measures: Measure[];
      prefs: NonNullable<typeof prefs.data>;
    }> => {
      const refetch = () => Promise.all([measures.refetch(), prefs.refetch()]);
      if (measures.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: { measures: measures.data.items, prefs: prefs.data },
          refetch,
        };
      }
      return { status: measures.isError || prefs.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ measures, prefs }) => (
        <div className="flex max-w-3xl flex-col gap-6">
          <Link to="/biometrics" className="inline-flex min-h-11 items-center gap-1 self-start">
            <ChevronLeft aria-hidden className="size-5" />
            {say({ key: "modules.biometrics.name" })}
          </Link>
          <h1 className="text-text-strong text-3xl">
            {say({ key: "modules.biometrics.recordings.title" })}
          </h1>
          <RecordingHistory measures={measures} prefs={prefs} />
        </div>
      )}
    </PageLoad>
  );
}
