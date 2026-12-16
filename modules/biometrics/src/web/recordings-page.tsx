import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery } from "@wellkin/core/web";
import type { Measurement } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingHistory } from "./recording-history.tsx";

/** The History tab at `/biometrics/recordings`: the recording history. */
export function RecordingsPage() {
  const client = useClient();
  const page = useQueries({
    queries: [measurementsQuery(client), prefsQuery(client)],
    combine: ([measurements, prefs]): PageQuery<{
      measurements: Measurement[];
      prefs: NonNullable<typeof prefs.data>;
    }> => {
      const refetch = () => Promise.all([measurements.refetch(), prefs.refetch()]);
      if (measurements.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: { measurements: measurements.data.items, prefs: prefs.data },
          refetch,
        };
      }
      return { status: measurements.isError || prefs.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ measurements, prefs }) => (
        <div className="flex flex-col gap-6">
          <RecordingHistory measurements={measurements} prefs={prefs} />
        </div>
      )}
    </PageLoad>
  );
}
