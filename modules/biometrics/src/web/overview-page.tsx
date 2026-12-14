import { useQueries } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { type CheckIn, checkInsQuery } from "./check-ins-query.ts";
import type { Measure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { CheckInCards, CheckInInvitation } from "./overview-check-ins.tsx";
import { OverviewMeasureCards } from "./overview-measure-cards.tsx";
import { prefsQuery } from "./readings-query.ts";
import { type Recording, recentRecordingsQuery } from "./recordings-query.ts";
import { FirstReadingInvitation, RecentRecordings } from "./recent-recordings.tsx";
import type { BiometricsText } from "./biometrics-text.ts";

interface Overview {
  checkIns: CheckIn[];
  measures: Measure[];
  prefs: Capabilities["core.prefs.get"]["output"];
  recordings: Recording[];
}

/**
 * The Overview tab at `/biometrics`: an invitation to the user's first check-in, a card for each
 * check-in, cards for the measures they record, and their recent recordings. Before the first
 * reading, an invitation to record one takes the recordings' place. Each section is its own
 * component, so Overview grows by section.
 */
export function OverviewPage() {
  const text = useText();
  const client = useClient();
  const page = useQueries({
    queries: [
      checkInsQuery(client),
      measuresQuery(client),
      prefsQuery(client),
      recentRecordingsQuery(client),
    ],
    combine: (queries): PageQuery<Overview> => {
      const [checkIns, measures, prefs, recordings] = queries;
      const refetch = () => Promise.all(queries.map((query) => query.refetch()));
      if (checkIns.isSuccess && measures.isSuccess && prefs.isSuccess && recordings.isSuccess) {
        return {
          status: "success",
          data: {
            checkIns: checkIns.data.items,
            measures: measures.data.items,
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
      {({ checkIns, measures, prefs, recordings }) => {
        const [first] = checkIns;
        return (
          <div className="flex max-w-5xl flex-col gap-8">
            <h1 className="text-text-strong text-3xl">
              {text({ key: "modules.biometrics.name" } satisfies BiometricsText)}
            </h1>
            {first && <CheckInInvitation checkIn={first} />}
            <CheckInCards checkIns={checkIns} measures={measures} />
            <OverviewMeasureCards measures={measures} prefs={prefs} />
            {/* No recordings is no readings: every reading belongs to one, and a recording goes
                with its last reading. */}
            {recordings.length === 0 ? (
              <FirstReadingInvitation />
            ) : (
              <RecentRecordings recordings={recordings} measures={measures} prefs={prefs} />
            )}
          </div>
        );
      }}
    </PageLoad>
  );
}
