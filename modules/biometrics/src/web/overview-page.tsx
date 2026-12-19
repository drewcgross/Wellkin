import { useQueries } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { Dashboard, PageLoad, type PageQuery } from "@wellkin/core/web";
import { type CheckIn, checkInsQuery } from "./check-ins-query.ts";
import type { Measurement } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { CheckInInvitation, CheckInPills } from "./overview-check-ins.tsx";
import { OverviewMeasurementCards } from "./overview-measurement-cards.tsx";
import { prefsQuery } from "./readings-query.ts";
import { type Recording, recentRecordingsQuery } from "./recordings-query.ts";
import { FirstReadingInvitation, RecentRecordings } from "./recent-recordings.tsx";

interface Overview {
  checkIns: CheckIn[];
  measurements: Measurement[];
  prefs: Capabilities["core.prefs.get"]["output"];
  recordings: Recording[];
}

/**
 * The Overview tab at `/biometrics`, a dashboard: an invitation to the user's first check-in, cards
 * for a few of the measurements they record (see `OverviewMeasurementCards`), a pill for each
 * check-in, and their recent recordings. Before the first reading, an invitation to record one
 * takes the recordings' place. Each section is its own component, so Overview grows by section.
 */
export function OverviewPage() {
  const client = useClient();
  const page = useQueries({
    queries: [
      checkInsQuery(client),
      measurementsQuery(client),
      prefsQuery(client),
      recentRecordingsQuery(client),
    ],
    combine: (queries): PageQuery<Overview> => {
      const [checkIns, measurements, prefs, recordings] = queries;
      const refetch = () => Promise.all(queries.map((query) => query.refetch()));
      if (checkIns.isSuccess && measurements.isSuccess && prefs.isSuccess && recordings.isSuccess) {
        return {
          status: "success",
          data: {
            checkIns: checkIns.data.items,
            measurements: measurements.data.items,
            prefs: prefs.data,
            recordings: recordings.data.items,
          },
          refetch,
        };
      }
      return { status: queries.some(({ isError }) => isError) ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ checkIns, measurements, prefs, recordings }) => {
        const [first] = checkIns;
        return (
          <Dashboard>
            {first && <CheckInInvitation checkIn={first} />}
            <OverviewMeasurementCards measurements={measurements} prefs={prefs} />
            <CheckInPills checkIns={checkIns} measurements={measurements} />
            {/* No recordings is no readings: every reading belongs to one, and a recording goes
                with its last reading. */}
            {recordings.length === 0 ? (
              <FirstReadingInvitation />
            ) : (
              <RecentRecordings recordings={recordings} measurements={measurements} prefs={prefs} />
            )}
          </Dashboard>
        );
      }}
    </PageLoad>
  );
}
