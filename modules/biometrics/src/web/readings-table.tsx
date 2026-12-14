import { useInfiniteQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { formatDate, formatTime, quantityDisplay } from "@wellkin/core";
import { ActionMenu, Button, ConfirmDialog, TextLink, toast, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DefinitionLabel } from "./definition-label.tsx";
import { RECORDINGS_PATH } from "./paths.ts";
import { asAssessed, definitionLabel, type Reading, type RecordedMeasure } from "./display.ts";
import { type ReadingRow, readingRows } from "./reading-days.ts";
import { ReadingEditor } from "./reading-editor.tsx";
import { readingDaysQuery } from "./readings-query.ts";
import { useRemoveReading } from "./remove-reading.tsx";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

/** Rows shown in the detail: enough to see the recent trend at a glance. View all shows the rest. */
const RECENT_READINGS = 5;

interface ReadingsTableProps {
  measure: RecordedMeasure;
  prefs: Prefs;
}

/**
 * The measure's recent readings as a compact table in a card, newest first, with View all leading
 * on to Recordings for earlier ones. A time is shown only on a day (in the user's timezone) with more than one
 * reading. Each reading's ⋯ menu corrects it in place or removes it after a confirm.
 */
export function ReadingsTable({ measure, prefs }: ReadingsTableProps) {
  const text = useText();
  const say = useBiometricsText();
  const titleId = useId();
  const { timeZone } = prefs;
  const readings = useInfiniteQuery(readingDaysQuery(useClient(), measure.id, timeZone));
  const allRows = readingRows(
    readings.data?.pages.flatMap((page) => page.readings) ?? [],
    timeZone,
  );
  const failed = readings.isError && !readings.isFetching;
  const shownRows = allRows.slice(0, RECENT_READINGS);

  // One reading is corrected at a time. Closing its editor, or a remove confirm, returns focus to
  // its ⋯ button; removing it, to the section heading, as the reading is gone.
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ReadingRow | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // The reading whose ⋯ button takes focus once it renders, after its editor closes.
  const [menuToFocus, setMenuToFocus] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The ⋯ button of the reading being removed, for the confirm to return focus to.
  const removeReturnsFocusTo = useRef<HTMLButtonElement | null>(null);
  const remove = useRemoveReading(() => {
    toast.success({ key: "modules.biometrics.recordings.removed" } satisfies BiometricsText);
    headingRef.current?.focus();
  });

  const displayOf = (reading: Reading) =>
    quantityDisplay(asAssessed(measure, reading), prefs.unitSystem);
  const whenOf = ({ reading, showTime }: ReadingRow) => {
    const takenAt = new Date(reading.takenAt);
    const date = formatDate(takenAt, timeZone);
    if (!showTime) return date;
    return say({
      key: "modules.biometrics.readingsTable.when",
      values: { date, time: formatTime(takenAt, timeZone) },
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
        {allRows.length > RECENT_READINGS && (
          <TextLink to={RECORDINGS_PATH}>
            {say({ key: "modules.biometrics.readingsTable.viewAll" })}
          </TextLink>
        )}
      </div>
      {readings.isSuccess && allRows.length === 0 && (
        <p className="text-text-muted">{say({ key: "modules.biometrics.readings.empty" })}</p>
      )}
      {allRows.length > 0 && (
        <div className="card px-4 py-2">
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
                          measure={measure}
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
                const value = displayOf(reading).format(reading.value);
                const when = whenOf(row);
                return (
                  <tr key={reading.id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap tabular-nums">{when}</td>
                    <td className="text-text-muted w-full py-3 pr-4 text-sm break-words">
                      {reading.note}
                    </td>
                    <td className="py-3 text-right">
                      <span className="flex flex-wrap items-baseline justify-end gap-x-2">
                        <span className="font-semibold whitespace-nowrap tabular-nums">
                          {value}
                        </span>
                        <DefinitionLabel label={definitionLabel(measure, reading)} />
                      </span>
                    </td>
                    <td className="w-11 py-0.5 text-right">
                      <ActionMenu
                        ref={registerMenuButton(reading.id)}
                        label={
                          {
                            key: "modules.biometrics.readingsTable.actions",
                            values: { value, when },
                          } satisfies BiometricsText
                        }
                        items={[
                          {
                            label: { key: "modules.biometrics.readingsTable.correct" },
                            onSelect: () => setCorrecting(reading.id),
                          },
                          {
                            label: { key: "modules.biometrics.readingsTable.remove" },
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
            {
              key: "modules.biometrics.readingsTable.removeDescription",
              values: {
                value: displayOf(removing.reading).format(removing.reading.value),
                when: whenOf(removing),
              },
            } satisfies BiometricsText
          }
          confirmLabel={
            { key: "modules.biometrics.recordings.removeConfirm" } satisfies BiometricsText
          }
          onConfirm={() => remove.mutate(removing.reading)}
        />
      )}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <CircleAlert aria-hidden className="text-error size-5" />
          <span>{say({ key: "modules.biometrics.readings.loadFailed" })}</span>
          <Button variant="secondary" onClick={() => void readings.refetch()}>
            {text({ key: "core.actions.tryAgain" })}
          </Button>
        </div>
      )}
    </section>
  );
}
