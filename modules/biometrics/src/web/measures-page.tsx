import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { ChevronLeft } from "lucide-react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";
import { MeasureDetail } from "./measure-detail.tsx";
import { MeasureCatalogue } from "./measure-catalogue.tsx";
import { measuresQuery } from "./measures-query.ts";
import { MEASURES_PATH, measurePath, TRACKING_GROUP_PARAM } from "./paths.ts";
import { prefsQuery } from "./readings-query.ts";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * The Measures tab at `/biometrics/measures/:measure`: the measure catalogue, with the selected
 * measure's detail beside it. A derived measure's detail is its calculated value instead of
 * readings. On a narrow page the catalogue and the detail take turns: the list, then a measure's
 * detail with a link back.
 * With a `trackingGroup` search parameter, the catalogue opens filtered to that tracking group, on
 * the first of its measures; otherwise no measure is chosen for the user.
 */
export function MeasuresPage() {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const selected = useParams().measure;
  const { search } = useLocation();
  const openedGroup = new URLSearchParams(search).get(TRACKING_GROUP_PARAM) ?? undefined;
  const client = useClient();
  const page = useQueries({
    queries: [measuresQuery(client), prefsQuery(client), trackingGroupsQuery(client)],
    combine: ([measures, prefs, groups]): PageQuery<{
      measures: Measure[];
      prefs: NonNullable<typeof prefs.data>;
      groups: TrackingGroup[];
    }> => {
      const all = [measures, prefs, groups];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      if (measures.isSuccess && prefs.isSuccess && groups.isSuccess) {
        return {
          status: "success",
          data: { measures: measures.data.items, prefs: prefs.data, groups: groups.data.items },
          refetch,
        };
      }
      return { status: all.some(({ isError }) => isError) ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ measures, prefs, groups }) => {
        const first = groups
          .find(({ id }) => id === openedGroup)
          ?.members.map((member) => measures.find(({ id }) => id === member))
          .find(Boolean);
        if (selected === undefined && first) {
          // Keeps the search, so the catalogue still opens filtered.
          return <Navigate to={{ pathname: measurePath(first.id), search }} replace />;
        }
        const active = measures.find(({ id }) => id === selected);
        return (
          // Sized by its own width, so a narrow page shows the list, then a measure's detail.
          <div className="@container flex flex-col gap-6">
            <h1 className="text-text-strong text-3xl">
              {say({ key: "modules.biometrics.measures" })}
            </h1>
            <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-start">
              <div className={`@3xl:w-72 @3xl:shrink-0 ${active ? "@max-3xl:hidden" : ""}`}>
                <MeasureCatalogue
                  measures={measures}
                  groups={groups}
                  prefs={prefs}
                  initialGroup={openedGroup}
                />
              </div>
              {!active && (
                <p className="text-text-muted @max-3xl:hidden">
                  {say({ key: "modules.biometrics.measures.choose" })}
                </p>
              )}
              {active && (
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Link
                    to={MEASURES_PATH}
                    className="inline-flex min-h-11 items-center gap-1 self-start @3xl:hidden"
                  >
                    <ChevronLeft aria-hidden className="size-4" />
                    {say({ key: "modules.biometrics.measures.backToList" })}
                  </Link>
                  <MeasureDetail measure={active} measures={measures} prefs={prefs} />
                </div>
              )}
            </div>
          </div>
        );
      }}
    </PageLoad>
  );
}
