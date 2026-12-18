import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ListDetailLayout, PageLoad, type PageQuery } from "@wellkin/core/web";
import { Navigate, useLocation, useParams } from "react-router";
import { addressOfFilter, type CatalogueKnown, filterOfAddress } from "./catalogue-address.ts";
import { NO_FILTER } from "./catalogue-filter.ts";
import type { Measurement } from "./display.ts";
import { MeasurementDetail } from "./measurement-detail.tsx";
import { MeasurementCatalogue } from "./measurement-catalogue.tsx";
import { measurementsQuery } from "./measurements-query.ts";
import { MEASUREMENTS_PATH, measurementPath, TRACKING_GROUP_PARAM } from "./paths.ts";
import { prefsQuery } from "./readings-query.ts";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/**
 * The Measurements tab at `/biometrics/measurements/:measurement`, a list and detail: the
 * measurement catalogue, with the selected measurement's detail beside it. A derived measurement's detail is its calculated value instead of
 * readings. On a narrow page the catalogue and the detail take turns: the list, then a measurement's
 * detail with a link back.
 * With a `trackingGroup` search parameter, the catalogue opens filtered to that tracking group, on
 * the first of its measurements; otherwise no measurement is chosen for the user. The catalogue's
 * filters are in the address, so the way back from a measurement returns to the list as it was.
 */
export function MeasurementsPage() {
  const say = useBiometricsText();
  const selected = useParams().measurement;
  const { search, state } = useLocation();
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
        const known: CatalogueKnown = {
          anyReadings: measurements.some(({ hasReadings }) => hasReadings),
          categories: measurements.flatMap((measurement) =>
            measurement.origin === "standard" ? [measurement.category] : [],
          ),
        };
        if (openedGroup !== undefined) {
          // Opened to a tracking group: its filter, on its first measurement unless one is chosen.
          const first = groups
            .find(({ id }) => id === openedGroup)
            ?.members.map((member) => measurements.find(({ id }) => id === member))
            .find(Boolean);
          const rest = new URLSearchParams(search);
          rest.delete(TRACKING_GROUP_PARAM);
          const pathname =
            selected === undefined && first
              ? measurementPath(first.id)
              : selected === undefined
                ? MEASUREMENTS_PATH
                : measurementPath(selected);
          return (
            <Navigate
              replace
              to={{
                pathname,
                search: addressOfFilter(
                  `?${rest.toString()}`,
                  { ...NO_FILTER, group: openedGroup },
                  known,
                ),
              }}
            />
          );
        }
        const active = measurements.find(({ id }) => id === selected);
        return (
          <ListDetailLayout
            heading={{ key: "modules.biometrics.measurements" } satisfies BiometricsText}
            back={{
              to: {
                pathname: MEASUREMENTS_PATH,
                search: addressOfFilter("", filterOfAddress(search, "", known), known),
              },
              state,
              label: { key: "modules.biometrics.measurements.backToList" } satisfies BiometricsText,
            }}
            list={
              <MeasurementCatalogue measurements={measurements} groups={groups} prefs={prefs} />
            }
            placeholder={<p>{say({ key: "modules.biometrics.measurements.choose" })}</p>}
            detail={
              active && (
                <MeasurementDetail measurement={active} measurements={measurements} prefs={prefs} />
              )
            }
          />
        );
      }}
    </PageLoad>
  );
}
