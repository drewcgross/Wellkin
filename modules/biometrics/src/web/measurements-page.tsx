import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery } from "@wellkin/core/web";
import { ChevronLeft } from "lucide-react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import type { Measurement } from "./display.ts";
import { MeasurementDetail } from "./measurement-detail.tsx";
import { MeasurementCatalogue } from "./measurement-catalogue.tsx";
import { measurementsQuery } from "./measurements-query.ts";
import { MEASUREMENTS_PATH, measurementPath, TRACKING_GROUP_PARAM } from "./paths.ts";
import { prefsQuery } from "./readings-query.ts";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";
import { useBiometricsText } from "./biometrics-text.ts";

/**
 * The Measurements tab at `/biometrics/measurements/:measurement`: the measurement catalogue, with the selected
 * measurement's detail beside it. A derived measurement's detail is its calculated value instead of
 * readings. On a narrow page the catalogue and the detail take turns: the list, then a measurement's
 * detail with a link back.
 * With a `trackingGroup` search parameter, the catalogue opens filtered to that tracking group, on
 * the first of its measurements; otherwise no measurement is chosen for the user.
 */
export function MeasurementsPage() {
  const say = useBiometricsText();
  const selected = useParams().measurement;
  const { search } = useLocation();
  const openedGroup = new URLSearchParams(search).get(TRACKING_GROUP_PARAM) ?? undefined;
  const client = useClient();
  const page = useQueries({
    queries: [measurementsQuery(client), prefsQuery(client), trackingGroupsQuery(client)],
    combine: ([measurements, prefs, groups]): PageQuery<{
      measurements: Measurement[];
      prefs: NonNullable<typeof prefs.data>;
      groups: TrackingGroup[];
    }> => {
      const all = [measurements, prefs, groups];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      if (measurements.isSuccess && prefs.isSuccess && groups.isSuccess) {
        return {
          status: "success",
          data: {
            measurements: measurements.data.items,
            prefs: prefs.data,
            groups: groups.data.items,
          },
          refetch,
        };
      }
      return { status: all.some(({ isError }) => isError) ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ measurements, prefs, groups }) => {
        const first = groups
          .find(({ id }) => id === openedGroup)
          ?.members.map((member) => measurements.find(({ id }) => id === member))
          .find(Boolean);
        if (selected === undefined && first) {
          // Keeps the search, so the catalogue still opens filtered.
          return <Navigate to={{ pathname: measurementPath(first.id), search }} replace />;
        }
        const active = measurements.find(({ id }) => id === selected);
        return (
          // Sized by its own width, so a narrow page shows the list, then a measurement's detail.
          <div className="@container flex flex-col gap-6">
            {/* The current tab names the page visibly; the heading names it for navigation. */}
            <h2 className="sr-only">{say({ key: "modules.biometrics.measurements" })}</h2>
            <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-start">
              <div className={`@3xl:w-72 @3xl:shrink-0 ${active ? "@max-3xl:hidden" : ""}`}>
                <MeasurementCatalogue
                  measurements={measurements}
                  groups={groups}
                  prefs={prefs}
                  initialGroup={openedGroup}
                />
              </div>
              {!active && (
                <p className="text-text-muted @max-3xl:hidden">
                  {say({ key: "modules.biometrics.measurements.choose" })}
                </p>
              )}
              {active && (
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Link
                    to={MEASUREMENTS_PATH}
                    className="inline-flex min-h-11 items-center gap-1 self-start @3xl:hidden"
                  >
                    <ChevronLeft aria-hidden className="size-4" />
                    {say({ key: "modules.biometrics.measurements.backToList" })}
                  </Link>
                  <MeasurementDetail
                    measurement={active}
                    measurements={measurements}
                    prefs={prefs}
                  />
                </div>
              )}
            </div>
          </div>
        );
      }}
    </PageLoad>
  );
}
