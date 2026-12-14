import { useInfiniteQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, formatTime, quantityDisplay } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type RecordedMeasure } from "./display.ts";
import { groupByDay } from "./reading-days.ts";
import { ReadingEditor } from "./reading-editor.tsx";
import { readingDaysQuery } from "./readings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface ReadingsByDayProps {
  measure: RecordedMeasure;
  prefs: Prefs;
}

/**
 * The measure's readings under day headings in the user's timezone, newest first, with "Show
 * earlier days" paging older days in (spec #21 stories 33-35). A time is shown only on a day with
 * more than one reading. A reading opens its inline edit form in place (stories 36-39).
 */
export function ReadingsByDay({ measure, prefs }: ReadingsByDayProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const { timeZone } = prefs;
  const readings = useInfiniteQuery(readingDaysQuery(useClient(), measure.id, timeZone));
  const days = groupByDay(readings.data?.pages.flatMap((page) => page.readings) ?? [], timeZone);
  const failed = readings.isError && !readings.isFetching;
  // One reading is edited at a time. Closing its editor returns focus to the reading; deleting
  // it, to the section heading, as the reading is gone.
  const [editing, setEditing] = useState<string | null>(null);
  const [focusOn, setFocusOn] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusOnMount = (element: HTMLButtonElement | null) => {
    if (!element) return;
    element.focus();
    setFocusOn(null);
  };

  return (
    <section aria-labelledby="readings-by-day" className="flex flex-col gap-4">
      <h3 id="readings-by-day" ref={headingRef} tabIndex={-1} className="text-text-strong text-xl">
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
            <h4 className="text-text-strong font-bold">
              {formatDate(new Date(first.takenAt), timeZone)}
            </h4>
            <ul className="flex flex-col gap-1">
              {ofDay.map((reading) => (
                <li key={reading.id}>
                  {editing === reading.id ? (
                    <ReadingEditor
                      reading={reading}
                      measure={measure}
                      prefs={prefs}
                      onClose={() => {
                        setEditing(null);
                        setFocusOn(reading.id);
                      }}
                      onDeleted={() => {
                        setEditing(null);
                        headingRef.current?.focus();
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      ref={focusOn === reading.id ? focusOnMount : undefined}
                      aria-description={say({ key: "modules.biometrics.readings.edit" })}
                      className="hover:bg-selected/50 flex min-h-11 w-full flex-wrap items-baseline gap-x-3 rounded-md px-2 py-2 text-left"
                      onClick={() => setEditing(reading.id)}
                    >
                      <span className="font-semibold tabular-nums">
                        {quantityDisplay(asAssessed(measure, reading), prefs.unitSystem).format(
                          reading.value,
                        )}
                      </span>
                      <DefinitionLabel label={definitionLabel(measure, reading)} />
                      {ofDay.length > 1 && (
                        <span className="text-text-muted tabular-nums">
                          {formatTime(new Date(reading.takenAt), timeZone)}
                        </span>
                      )}
                      {reading.note !== null && (
                        <span className="text-text-muted">{reading.note}</span>
                      )}
                    </button>
                  )}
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
