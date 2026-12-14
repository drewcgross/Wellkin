import { useInfiniteQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, formatTime, quantityDisplay } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, Pencil } from "lucide-react";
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
 * earlier recordings" paging older ones in. Edit opens a recording's form in place, one at a time.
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
        <p className="border-border bg-surface text-text-muted rounded-xl border p-6">
          {say({ key: "modules.biometrics.recordings.empty" })}
        </p>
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
      className="border-border bg-surface flex flex-col gap-3 rounded-xl border p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 id={`${id}-when`} className="text-text-strong text-lg font-bold tabular-nums">
          {text({
            key: "modules.biometrics.recordings.when",
            values: {
              date: formatDate(takenAt, prefs.timeZone),
              time: formatTime(takenAt, prefs.timeZone),
            },
          } satisfies BiometricsText)}
        </h3>
        <Button variant="secondary" ref={editRef} aria-describedby={`${id}-when`} onClick={onEdit}>
          <Pencil aria-hidden className="size-4" />
          {text({ key: "modules.biometrics.recordings.editAction" } satisfies BiometricsText)}
        </Button>
      </div>
      <ul className="flex flex-wrap gap-x-8 gap-y-3">
        {recording.readings.map((reading) => {
          const measure = measures.get(reading.measure);
          if (!measure) return null;
          return (
            <li key={reading.id} className="flex min-w-0 flex-col">
              <span className="text-text-muted text-sm">{text(measureName(measure))}</span>
              <span className="text-text-strong text-xl font-bold tabular-nums">
                {quantityDisplay(asAssessed(measure, reading), prefs.unitSystem).format(
                  reading.value,
                )}
              </span>
              <DefinitionLabel label={definitionLabel(measure, reading)} />
            </li>
          );
        })}
      </ul>
      {recording.note !== null && (
        <p className="text-text-muted border-border border-t pt-3 break-words">{recording.note}</p>
      )}
    </article>
  );
}
