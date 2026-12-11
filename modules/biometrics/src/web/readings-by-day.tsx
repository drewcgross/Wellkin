import { useInfiniteQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, formatTime } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle } from "lucide-react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureDisplay } from "./display.ts";
import { groupByDay } from "./reading-days.ts";
import { readingDaysQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface ReadingsByDayProps {
  measure: Measure;
  prefs: Prefs;
}

/**
 * The measure's readings under day headings in the user's timezone, newest first, with "Show
 * earlier days" paging older days in (spec #21 stories 33-35). A time is shown only on a day with
 * more than one reading.
 */
export function ReadingsByDay({ measure, prefs }: ReadingsByDayProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const { timeZone } = prefs;
  const readings = useInfiniteQuery(readingDaysQuery(useClient(), measure.id, timeZone));
  const display = measureDisplay(measure, prefs.unitSystem);
  const days = groupByDay(readings.data?.pages.flatMap((page) => page.readings) ?? [], timeZone);
  const failed = readings.isError && !readings.isFetching;

  return (
    <section aria-labelledby="readings-by-day" className="flex flex-col gap-4">
      <h3 id="readings-by-day" className="text-xl">
        {say({ key: "modules.biometrics.readings.title" })}
      </h3>
      {readings.isSuccess && days.length === 0 && (
        <p className="text-text-muted">{say({ key: "modules.biometrics.readings.empty" })}</p>
      )}
      {days.map(({ date, readings: ofDay }) => {
        const [first] = ofDay;
        if (!first) return null;
        return (
          <div key={date} className="flex flex-col gap-2">
            <h4 className="font-bold">{formatDate(new Date(first.takenAt), timeZone)}</h4>
            <ul className="flex flex-col gap-1">
              {ofDay.map((reading) => (
                <li key={reading.id} className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-semibold tabular-nums">
                    {display.format(reading.value)}
                  </span>
                  {ofDay.length > 1 && (
                    <span className="text-text-muted tabular-nums">
                      {formatTime(new Date(reading.takenAt), timeZone)}
                    </span>
                  )}
                  {reading.note !== null && <span className="text-text-muted">{reading.note}</span>}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <CircleAlert aria-hidden className="text-error size-5" />
          <span>{say({ key: "modules.biometrics.readings.loadFailed" })}</span>
          <Button
            variant="secondary"
            onClick={() =>
              void (readings.isFetchNextPageError ? readings.fetchNextPage() : readings.refetch())
            }
          >
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
      )}
      {readings.hasNextPage && !failed && (
        <Button
          variant="secondary"
          className="self-start"
          disabled={readings.isFetchingNextPage}
          onClick={() => void readings.fetchNextPage()}
        >
          {readings.isFetchingNextPage && (
            <LoaderCircle aria-hidden className="size-5 animate-spin" />
          )}
          {say({ key: "modules.biometrics.readings.showEarlier" })}
        </Button>
      )}
    </section>
  );
}
