import { useInfiniteQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { formatTime } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, Pencil } from "lucide-react";
import { type ReactNode, useId, useMemo, useRef, useState } from "react";
import type { Measurement } from "./display.ts";
import { recordingDays } from "./recording-days.ts";
import { RecordingEditor } from "./recording-editor.tsx";
import { RecordingRow } from "./recording-row.tsx";
import { type Recording, recordingsQuery } from "./recordings-query.ts";
import {
  type BiometricsText,
  type Prefs,
  useBiometricsText,
  useTakenOn,
} from "./biometrics-text.ts";

interface RecordingHistoryProps {
  measurements: readonly Measurement[];
  prefs: Prefs;
}

/**
 * The user's recordings, newest collected first, grouped under the day each was collected, each
 * with its readings, time and note, with "Show earlier recordings" paging older ones in. Correct opens a recording's form in place, one at a time.
 */
export function RecordingHistory({ measurements, prefs }: RecordingHistoryProps) {
  const text = useText();
  const say = useBiometricsText();
  const titleId = useId();
  const recordings = useInfiniteQuery(recordingsQuery(useClient()));
  const byId = useMemo(
    () => new Map(measurements.map((measurement) => [measurement.id, measurement])),
    [measurements],
  );
  const items = recordings.data?.pages.flatMap((page) => page.items) ?? [];
  const failed = recordings.isError && !recordings.isFetching;
  // Closing an editor returns focus to its recording's Correct; a removed recording, to the heading.
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [focusOn, setFocusOn] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusOnMount = (element: HTMLButtonElement | null) => {
    if (!element) return;
    element.focus();
    setFocusOn(null);
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <h2 id={titleId} ref={headingRef} tabIndex={-1} className="sr-only">
        {say({ key: "modules.biometrics.recordings.title" })}
      </h2>
      {recordings.isSuccess && items.length === 0 && (
        <p className="card text-text-muted p-6">
          {say({ key: "modules.biometrics.recordings.empty" })}
        </p>
      )}
      {recordingDays(items, prefs.timeZone).map(({ day, recordings: onDay }) => (
        <RecordingDay key={day} when={new Date(onDay[0].takenAt)} prefs={prefs}>
          {onDay.map((recording) => (
            <li key={recording.id}>
              {correcting === recording.id ? (
                <div className="p-2">
                  <RecordingEditor
                    recording={recording}
                    measurements={byId}
                    prefs={prefs}
                    onClose={() => {
                      setCorrecting(null);
                      setFocusOn(recording.id);
                    }}
                    onDeleted={() => {
                      setCorrecting(null);
                      headingRef.current?.focus();
                    }}
                  />
                </div>
              ) : (
                <RecordingSummary
                  recording={recording}
                  measurements={byId}
                  prefs={prefs}
                  correctRef={focusOn === recording.id ? focusOnMount : undefined}
                  onCorrect={() => setCorrecting(recording.id)}
                />
              )}
            </li>
          ))}
        </RecordingDay>
      ))}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <CircleAlert aria-hidden className="text-error size-5" />
          <span>{say({ key: "modules.biometrics.recordings.loadFailed" })}</span>
          <Button
            variant="secondary"
            onClick={() =>
              void (recordings.isFetchNextPageError
                ? recordings.fetchNextPage()
                : recordings.refetch())
            }
          >
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
      )}
      {recordings.hasNextPage && !failed && (
        <Button
          variant="secondary"
          className="self-start"
          disabled={recordings.isFetchingNextPage}
          onClick={() => void recordings.fetchNextPage()}
        >
          {recordings.isFetchingNextPage && (
            <LoaderCircle aria-hidden className="size-5 animate-spin" />
          )}
          {say({ key: "modules.biometrics.recordings.showEarlier" })}
        </Button>
      )}
    </section>
  );
}

interface RecordingDayProps {
  /** A moment on the day, for its heading. */
  when: Date;
  prefs: Prefs;
  children: ReactNode;
}

/** One day's recordings under its date, as a table-like list of rows. */
function RecordingDay({ when, prefs, children }: RecordingDayProps) {
  const headingId = useId();
  const takenOn = useTakenOn(prefs.timeZone);
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="text-text-strong text-lg font-bold tabular-nums">
        {takenOn(when)}
      </h3>
      <ul className="card divide-border flex flex-col divide-y">{children}</ul>
    </section>
  );
}

interface RecordingSummaryProps {
  recording: Recording;
  measurements: ReadonlyMap<string, Measurement>;
  prefs: Prefs;
  correctRef: ((element: HTMLButtonElement | null) => void) | undefined;
  onCorrect: () => void;
}

/** One recording as listed under its day: its readings, its time and Correct, then its note. */
function RecordingSummary({
  recording,
  measurements,
  prefs,
  correctRef,
  onCorrect,
}: RecordingSummaryProps) {
  const text = useText();
  const whenId = useId();
  const takenOn = useTakenOn(prefs.timeZone);
  const takenAt = new Date(recording.takenAt);

  return (
    <article aria-labelledby={whenId} className="flex flex-col px-4 py-1.5">
      <span id={whenId} className="sr-only">
        {text({
          key: "modules.biometrics.recordings.when",
          values: {
            date: takenOn(takenAt),
            time: formatTime(takenAt, prefs.timeZone),
          },
        } satisfies BiometricsText)}
      </span>
      <RecordingRow
        recording={recording}
        measurements={measurements}
        prefs={prefs}
        when={<span aria-hidden>{formatTime(takenAt, prefs.timeZone)}</span>}
        action={
          <Button variant="link" ref={correctRef} aria-describedby={whenId} onClick={onCorrect}>
            <Pencil aria-hidden className="size-4" />
            {text({ key: "modules.biometrics.recordings.correctAction" } satisfies BiometricsText)}
          </Button>
        }
      />
      {recording.note !== null && (
        <p className="text-text-muted pb-1.5 text-sm break-words">{recording.note}</p>
      )}
    </article>
  );
}
