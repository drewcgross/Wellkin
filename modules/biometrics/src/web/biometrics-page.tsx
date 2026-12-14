import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { Link, Navigate, NavLink, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { DerivedDetail, DerivedSummary } from "./derived-value.tsx";
import { isDerived, isRecorded, type Measure } from "./display.ts";
import { LatestReading, LatestSummary } from "./latest-reading.tsx";
import { measuresQuery } from "./measures-query.ts";
import { OverTime } from "./over-time.tsx";
import { QuickLog } from "./quick-log.tsx";
import { ReadingsByDay } from "./readings-by-day.tsx";
import { prefsQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * Biometrics master-detail at `/biometrics/:measure` (spec #21 "UI shell and screens"): the
 * measure list, with the selected measure's detail beside it, and the Record action (spec #51).
 * A derived measure's detail is its calculated value instead of readings.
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
              <Link
                to="/biometrics/record"
                className="bg-primary text-on-primary hover:bg-primary-hover inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold no-underline"
              >
                <Plus aria-hidden className="size-5" />
                {say({ key: "modules.biometrics.record" })}
              </Link>
            </div>
            <div className="flex flex-wrap items-start gap-8">
              <nav aria-label={say({ key: "modules.biometrics.measures" })} className="w-64">
                <ul className="flex flex-col gap-1">
                  {measures.map((measure) => (
                    <li key={measure.id}>
                      {/* Active is tint plus a bar, never colour alone (aria-current too). */}
                      <NavLink
                        to={`/biometrics/${measure.id}`}
                        className={({ isActive }) =>
                          `relative flex flex-col rounded-md py-3 pr-3 pl-4 text-text no-underline hover:bg-selected/50 ${isActive ? "bg-selected/50 before:absolute before:inset-y-1 before:left-0 before:w-1 before:rounded-full before:bg-primary" : ""}`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className={isActive ? "font-bold" : undefined}>
                              {text({ key: measure.nameKey })}
                            </span>
                            {isRecorded(measure) ? (
                              <LatestSummary measure={measure} prefs={prefs} />
                            ) : (
                              isDerived(measure) && (
                                <DerivedSummary measure={measure} prefs={prefs} />
                              )
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              {active && (
                <section
                  aria-labelledby="measure-detail"
                  className="flex min-w-0 flex-1 flex-col gap-6"
                >
                  <h2 id="measure-detail" className="text-2xl">
                    {text({ key: active.nameKey })}
                  </h2>
                  {isRecorded(active) ? (
                    <>
                      <LatestReading measure={active} prefs={prefs} />
                      {/* Keyed so switching measure starts a fresh draft. */}
                      <QuickLog key={active.id} measure={active} prefs={prefs} />
                      {/* Keyed so switching measure resets the range to 3M. */}
                      <OverTime key={`over-time-${active.id}`} measure={active} prefs={prefs} />
                      <ReadingsByDay measure={active} prefs={prefs} />
                    </>
                  ) : (
                    isDerived(active) && (
                      <DerivedDetail
                        key={active.id}
                        measure={active}
                        prefs={prefs}
                        measures={measures}
                      />
                    )
                  )}
                </section>
              )}
            </div>
          </div>
        );
      }}
    </PageLoad>
  );
}
