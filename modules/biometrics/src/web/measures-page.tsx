import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { ButtonLink, PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { Navigate, useLocation, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";
import { MeasureDetail } from "./measure-detail.tsx";
import { MeasureCatalogue } from "./measure-catalogue.tsx";
import { measuresQuery } from "./measures-query.ts";
import { measurePath, NEW_MEASURE_PATH, TRACKING_GROUP_PARAM } from "./paths.ts";
import { prefsQuery } from "./readings-query.ts";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * The Measures tab at `/biometrics/measures/:measure` (spec #21 "UI shell and screens"): the
 * measure catalogue, with the selected measure's detail beside it. A derived measure's detail is its
 * calculated value instead of readings. `/biometrics/measures` opens the first measure; with a
 * `trackingGroup` search parameter, the catalogue opens filtered to that tracking group and the
 * first of its measures.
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
        const groupMembers = groups.find(({ id }) => id === openedGroup)?.members ?? [];
        const first =
          groupMembers.map((member) => measures.find(({ id }) => id === member)).find(Boolean) ??
          measures[0];
        if (selected === undefined && first) {
          // Keeps the search, so the catalogue still opens filtered.
          return <Navigate to={{ pathname: measurePath(first.id), search }} replace />;
        }
        const active = measures.find(({ id }) => id === selected);
        return (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-text-strong text-3xl">
                {say({ key: "modules.biometrics.measures" })}
              </h1>
              <ButtonLink to={NEW_MEASURE_PATH} variant="secondary">
                <Plus aria-hidden className="size-5" />
                {say({ key: "modules.biometrics.customMeasure.new" })}
              </ButtonLink>
            </div>
            <div className="flex flex-wrap items-start gap-8">
              <MeasureCatalogue
                measures={measures}
                groups={groups}
                prefs={prefs}
                initialGroup={openedGroup}
              />
              {active && <MeasureDetail measure={active} measures={measures} prefs={prefs} />}
            </div>
          </div>
        );
      }}
    </PageLoad>
  );
}
