import { useInfiniteQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, formatTime, quantityDisplay } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type Measure, measureName } from "./display.ts";
import { RecordingEditor } from "./recording-editor.tsx";
import { type Recording, recordingsQuery } from "./recordings-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

interface RecordingHistoryProps {
  measures: readonly Measure[];
  prefs: Prefs;
}

/**
 * The user's recordings, newest collected first, each with its time, note and readings, with "Show
 * earlier recordings" paging older ones in (spec #51 "Recording history"). Edit opens a
 * recording's form in place, one at a time.
 */
export function RecordingHistory({ measures, prefs }: RecordingHistoryProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const recordings = useInfiniteQuery(recordingsQuery(useClient()));
  const byId = useMemo(() => new Map(measures.map((measure) => [measure.id, measure])), [measures]);
  const items = recordings.data?.pages.flatMap((page) => page.items) ?? [];
  const failed = recordings.isError && !recordings.isFetching;
  // Closing an editor returns focus to its recording's Edit; a removed recording, to the heading.
  const [editing, setEditing] = useState<string | null>(null);
  const [focusOn, setFocusOn] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusOnMount = (element: HTMLButtonElement | null) => {
    if (!element) return;
    element.focus();
    setFocusOn(null);
  };

  return (
    <section aria-labelledby="recordings" className="flex flex-col gap-4">
      <h2 id="recordings" ref={headingRef} tabIndex={-1} className="sr-only">
        {say({ key: "modules.biometrics.recordings.title" })}
      </h2>
      {recordings.isSuccess && items.length === 0 && (
        <p className="text-text-muted">{say({ key: "modules.biometrics.recordings.empty" })}</p>
      )}
      <ul className="flex flex-col gap-3">
        {items.map((recording) => (
          <li key={recording.id}>
            {editing === recording.id ? (
              <RecordingEditor
                recording={recording}
                measures={byId}
                prefs={prefs}
                onClose={() => {
                  setEditing(null);
                  setFocusOn(recording.id);
                }}
                onDeleted={() => {
                  setEditing(null);
                  headingRef.current?.focus();
                }}
              />
            ) : (
              <RecordingSummary
                recording={recording}
                measures={byId}
                prefs={prefs}
                editRef={focusOn === recording.id ? focusOnMount : undefined}
                onEdit={() => setEditing(recording.id)}
              />
            )}
          </li>
        ))}
      </ul>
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

interface RecordingSummaryProps {
  recording: Recording;
  measures: ReadonlyMap<string, Measure>;
  prefs: Prefs;
  editRef: ((element: HTMLButtonElement | null) => void) | undefined;
  onEdit: () => void;
}

/** One recording as listed: when, its note and its readings, with Edit. */
function RecordingSummary({ recording, measures, prefs, editRef, onEdit }: RecordingSummaryProps) {
  const text = useText();
  const id = useId();
  const takenAt = new Date(recording.takenAt);

  return (
    <article
      aria-labelledby={`${id}-when`}
      className="border-border flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4"
    >
      <div className="flex min-w-0 flex-col gap-2">
        <h3 id={`${id}-when`} className="font-bold tabular-nums">
          {text({
            key: "modules.biometrics.recordings.when",
            values: {
              date: formatDate(takenAt, prefs.timeZone),
              time: formatTime(takenAt, prefs.timeZone),
            },
          } satisfies BiometricsText)}
        </h3>
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          {recording.readings.map((reading) => {
            const measure = measures.get(reading.measure);
            if (!measure) return null;
            return (
              <li key={reading.id} className="flex gap-2">
                <span className="text-text-muted">{text(measureName(measure))}</span>
                <span className="font-semibold tabular-nums">
                  {quantityDisplay(asAssessed(measure, reading), prefs.unitSystem).format(
                    reading.value,
                  )}
                </span>
                <DefinitionLabel label={definitionLabel(measure, reading)} />
              </li>
            );
          })}
        </ul>
        {recording.note !== null && <p className="text-text-muted">{recording.note}</p>}
      </div>
      <Button variant="secondary" ref={editRef} aria-describedby={`${id}-when`} onClick={onEdit}>
        {text({ key: "modules.biometrics.recordings.editAction" } satisfies BiometricsText)}
      </Button>
    </article>
  );
}
