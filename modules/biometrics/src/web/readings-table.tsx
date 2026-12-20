import { useInfiniteQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { formatTime, quantityDisplay } from "@wellkin/core";
import {
  ActionMenu,
  Button,
  ConfirmDialog,
  DelayedSpinner,
  toast,
  useText,
  useDateAsOf,
} from "@wellkin/core/web";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type Reading, type RecordedMeasurement } from "./display.ts";
import { type ReadingRow, readingRows } from "./reading-days.ts";
import { ReadingEditor } from "./reading-editor.tsx";
import { readingDaysQuery } from "./readings-query.ts";
import { useRemoveReading } from "./remove-reading.tsx";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";
import { useValueWords, type ValueWords, ValueText } from "./value-text.tsx";

/** Rows shown before View all: enough to see the recent trend at a glance. */
const RECENT_READINGS = 5;

interface ReadingsTableProps {
  measurement: RecordedMeasurement;
  prefs: Prefs;
}

/**
 * The measurement's readings as a compact table in a card, newest first: the recent few, then View all
 * shows the rest in place and pages through earlier ones. A time is shown only on a day (in the
 * user's timezone) with more than one reading. Each reading's ⋯ menu, older ones' too, corrects it
 * in place or removes it after a confirm.
 */
export function ReadingsTable({ measurement, prefs }: ReadingsTableProps) {
  const text = useText();
  const say = useBiometricsText();
  const titleId = useId();
  const { timeZone } = prefs;
  const takenOn = useDateAsOf(prefs);
  const readings = useInfiniteQuery(readingDaysQuery(useClient(), measurement.id, timeZone));
  const allRows = readingRows(
    readings.data?.pages.flatMap((page) => page.readings) ?? [],
    timeZone,
  );
  const failed = readings.isError && !readings.isFetching;
  const [expanded, setExpanded] = useState(false);
  const shownRows = expanded ? allRows : allRows.slice(0, RECENT_READINGS);

  // One reading is corrected at a time. Closing its editor, or a remove confirm, returns focus to
  // its ⋯ button; removing it, to the section heading, as the reading is gone.
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ReadingRow | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // The reading whose ⋯ button takes focus once it renders: after its editor closes, or the
  // first row View all reveals.
  const [menuToFocus, setMenuToFocus] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Where the remove confirm returns focus: the reading's ⋯ button, or the heading once confirmed.
  const removeReturnsFocusTo = useRef<HTMLElement | null>(null);
  const remove = useRemoveReading(() => {
    toast.success({ key: "modules.biometrics.recordings.removed" } satisfies BiometricsText);
    headingRef.current?.focus();
  });

  const valueWords = useValueWords();
  const wordsOf = (reading: Reading) => {
    const display = quantityDisplay(asAssessed(measurement, reading), prefs.unitSystem);
    return valueWords(display.format(reading.value), display.bounds);
  };
  const whenOf = ({ reading, showTime }: ReadingRow) => {
    const takenAt = new Date(reading.takenAt);
    const date = takenOn(takenAt);
    if (!showTime) return date;
    return say({
      key: "modules.biometrics.readingsTable.when",
      values: { date, time: formatTime(takenAt, prefs) },
    });
  };
  // Each row's ⋯ button by reading id; focused as it mounts when it is `menuToFocus`.
  const menuButtonsById = useRef(new Map<string, HTMLButtonElement>());
  const registerMenuButton = (id: string) => (element: HTMLButtonElement | null) => {
    if (!element) {
      menuButtonsById.current.delete(id);
      return;
    }
    menuButtonsById.current.set(id, element);
    if (menuToFocus === id) {
      element.focus();
      setMenuToFocus(null);
    }
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h3 id={titleId} ref={headingRef} tabIndex={-1} className="text-text-strong text-xl">
          {say({ key: "modules.biometrics.readings.title" })}
        </h3>
        {!expanded && allRows.length > RECENT_READINGS && (
          <Button
            variant="link"
            onClick={() => {
              setExpanded(true);
              setMenuToFocus(allRows[RECENT_READINGS]?.reading.id ?? null);
            }}
          >
            {say({ key: "modules.biometrics.readingsTable.viewAll" })}
          </Button>
        )}
      </div>
      {/* Loading, empty and failed each read as their own state: a slow load never looks empty. */}
      {readings.isPending && <DelayedSpinner className="min-h-24" />}
      {readings.isSuccess && allRows.length === 0 && (
        <p className="text-text-muted">{say({ key: "modules.biometrics.readings.empty" })}</p>
      )}
      {allRows.length > 0 && (
        <div className="card @container px-4 py-2">
          <table aria-labelledby={titleId} className="w-full border-collapse text-left">
            {/* The columns read plainly without headers; they are there for assistive technology. */}
            <thead className="sr-only">
              <tr>
                <th scope="col">{say({ key: "modules.biometrics.readingsTable.date" })}</th>
                <th scope="col">{say({ key: "modules.biometrics.readingsTable.note" })}</th>
                <th scope="col">{say({ key: "modules.biometrics.readingsTable.value" })}</th>
                <th scope="col">
                  {say({ key: "modules.biometrics.readingsTable.actionsColumn" })}
                </th>
              </tr>
            </thead>
            <tbody>
              {shownRows.map((row) => {
                const { reading } = row;
                if (correcting === reading.id) {
                  return (
                    <tr key={reading.id}>
                      <td colSpan={4} className="py-2">
                        <ReadingEditor
                          reading={reading}
                          measurement={measurement}
                          prefs={prefs}
                          onClose={() => {
                            setCorrecting(null);
                            setMenuToFocus(reading.id);
                          }}
                        />
                      </td>
                    </tr>
                  );
                }
                const value = wordsOf(reading);
                const when = whenOf(row);
                return (
                  <tr key={reading.id} className="align-top">
                    {/* In a narrow card the note shows under the date (drawn there, with empty
                        alternative text, so it is read once, in its own cell) and the value and ⋯
                        stay in view. */}
                    <td
                      data-note={reading.note ?? undefined}
                      className="after:text-text-muted py-3 pr-4 tabular-nums after:block after:text-sm after:break-words @max-md:after:content-[attr(data-note)_/_''] @md:whitespace-nowrap"
                    >
                      {when}
                    </td>
                    <td className="text-text-muted w-full py-3 pr-4 text-sm break-words @max-md:sr-only">
                      {reading.note}
                    </td>
                    <td className="py-3 text-right">
                      <span className="flex flex-wrap items-baseline justify-end gap-x-2">
                        <span className="font-semibold whitespace-nowrap tabular-nums">
                          <ValueText words={value} />
                        </span>
                        <DefinitionLabel label={definitionLabel(measurement, reading)} />
                      </span>
                    </td>
                    <td className="w-11 py-0.5 text-right">
                      <ActionMenu
                        ref={registerMenuButton(reading.id)}
                        label={
                          {
                            key: "modules.biometrics.readingsTable.actions",
                            values: { value: value.spoken, when },
                          } satisfies BiometricsText
                        }
                        items={[
                          {
                            label: { key: "modules.biometrics.readingsTable.correct" },
                            onSelect: () => setCorrecting(reading.id),
                          },
                          {
                            label: { key: "modules.biometrics.readingsTable.remove" },
                            destructive: true,
                            onSelect: () => {
                              removeReturnsFocusTo.current =
                                menuButtonsById.current.get(reading.id) ?? null;
                              setRemoving(row);
                              setConfirmOpen(true);
                            },
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {removing && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          returnFocusTo={removeReturnsFocusTo}
          title={{ key: "modules.biometrics.recordings.removeTitle" } satisfies BiometricsText}
          description={
            <RemoveDescription value={wordsOf(removing.reading)} when={whenOf(removing)} />
          }
          confirmLabel={
            { key: "modules.biometrics.recordings.removeConfirm" } satisfies BiometricsText
          }
          onConfirm={() => {
            // The reading's ⋯ button may be gone before the confirm finishes closing.
            removeReturnsFocusTo.current = headingRef.current;
            remove.mutate(removing.reading);
          }}
        />
      )}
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
      {expanded && readings.hasNextPage && !failed && (
        <Button
          variant="link"
          className="self-start"
          disabled={readings.isFetchingNextPage}
          onClick={() => void readings.fetchNextPage()}
        >
          {readings.isFetchingNextPage && (
            <LoaderCircle aria-hidden className="size-5 animate-spin" />
          )}
          {say({ key: "modules.biometrics.readingsTable.showEarlier" })}
        </Button>
      )}
    </section>
  );
}

/** What Remove's confirm says of the reading: its value shown "4 / 5", read "4 out of 5". */
function RemoveDescription({ value, when }: { value: ValueWords; when: string }) {
  const say = useBiometricsText();
  const sentence = (shown: string) =>
    say({
      key: "modules.biometrics.readingsTable.removeDescription",
      values: { value: shown, when },
    });
  return <ValueText words={{ shown: sentence(value.shown), spoken: sentence(value.spoken) }} />;
}
