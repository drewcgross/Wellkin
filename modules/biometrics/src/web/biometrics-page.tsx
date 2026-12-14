import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { History, ListChecks, Pencil, Plus } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureName, measureDescription } from "./display.ts";
import { LatestReading } from "./latest-reading.tsx";
import { MeasureCatalogue } from "./measure-catalogue.tsx";
import { measuresQuery } from "./measures-query.ts";
import { OverTime } from "./over-time.tsx";
import { QuickLog } from "./quick-log.tsx";
import { ReadingsByDay } from "./readings-by-day.tsx";
import { prefsQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * Biometrics master-detail at `/biometrics/:measure` (spec #21 "UI shell and screens"): the
 * measure catalogue, with the selected measure's detail beside it, and the Record action (spec #51).
 * `/biometrics` opens the first measure.
 */
export function BiometricsPage() {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const selected = useParams().measure;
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
      {({ measures, prefs }) => {
        const [first] = measures;
        if (selected === undefined && first) {
          return <Navigate to={`/biometrics/${first.id}`} replace />;
        }
        const active = measures.find(({ id }) => id === selected);
        return (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-3xl">{say({ key: "modules.biometrics.name" })}</h1>
              <div className="flex flex-wrap items-center gap-4">
                <Link to="/biometrics/measures/new" className="inline-flex min-h-11 items-center">
                  {say({ key: "modules.biometrics.customMeasure.new" })}
                </Link>
                <Link
                  to="/biometrics/recordings"
                  className="inline-flex min-h-11 items-center gap-1"
                >
                  <History aria-hidden className="size-5" />
                  {say({ key: "modules.biometrics.recordings.title" })}
                </Link>
                <Link
                  to="/biometrics/check-ins"
                  className="border-border-strong text-text hover:bg-selected/50 inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 font-semibold no-underline"
                >
                  <ListChecks aria-hidden className="size-5" />
                  {say({ key: "modules.biometrics.checkIns.action" })}
                </Link>
                <Link
                  to="/biometrics/record"
                  className="bg-primary text-on-primary hover:bg-primary-hover inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold no-underline"
                >
                  <Plus aria-hidden className="size-5" />
                  {say({ key: "modules.biometrics.record" })}
                </Link>
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-8">
              <MeasureCatalogue measures={measures} prefs={prefs} />
              {active && (
                <section
                  aria-labelledby="measure-detail"
                  className="flex min-w-0 flex-1 flex-col gap-6"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h2 id="measure-detail" className="text-2xl">
                        {text(measureName(active))}
                      </h2>
                      {active.origin === "custom" && (
                        <Link
                          to={`/biometrics/measures/${active.id}`}
                          className="inline-flex min-h-11 items-center gap-1"
                        >
                          <Pencil aria-hidden className="size-4" />
                          {say({ key: "modules.biometrics.customMeasure.edit" })}
                        </Link>
                      )}
                    </div>
                    {(active.origin === "standard" || active.description !== "") && (
                      <p className="text-text-muted">{text(measureDescription(active))}</p>
                    )}
                  </div>
                  <LatestReading measure={active} prefs={prefs} />
                  {/* Keyed so switching measure starts a fresh draft. */}
                  <QuickLog key={active.id} measure={active} prefs={prefs} />
                  {/* Keyed so switching measure resets the range to 3M. */}
                  <OverTime key={`over-time-${active.id}`} measure={active} prefs={prefs} />
                  <ReadingsByDay measure={active} prefs={prefs} />
                </section>
              )}
            </div>
          </div>
        );
      }}
    </PageLoad>
  );
}
