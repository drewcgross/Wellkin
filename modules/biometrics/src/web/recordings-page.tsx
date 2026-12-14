import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery } from "@wellkin/core/web";
import type { Measure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingHistory } from "./recording-history.tsx";
import { useBiometricsText } from "./biometrics-text.ts";

/** The Recordings tab at `/biometrics/recordings`: the recording history. */
export function RecordingsPage() {
  const say = useBiometricsText();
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
          <h1 className="text-text-strong text-3xl">
            {say({ key: "modules.biometrics.recordings.title" })}
          </h1>
          <RecordingHistory measures={measures} prefs={prefs} />
        </div>
      )}
    </PageLoad>
  );
}
