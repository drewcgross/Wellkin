import { useInfiniteQuery } from "@tanstack/react-query";
import { type Capabilities, useClient } from "@wellkin/client";
import { type DescriptorOf, formatDate, formatTime, quantityDisplay } from "@wellkin/core";
import { ActionMenu, Button, ConfirmDialog, toast, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { DefinitionLabel } from "./definition-label.tsx";
import { asAssessed, definitionLabel, type Reading, type RecordedMeasure } from "./display.ts";
import { type ReadingRow, readingRows } from "./reading-days.ts";
import { ReadingEditor } from "./reading-editor.tsx";
import { readingDaysQuery } from "./readings-query.ts";
import { useRemoveReading } from "./remove-reading.tsx";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Pick<Capabilities["core.prefs.get"]["output"], "unitSystem" | "timeZone">;

/** Rows shown before View all: enough to see the recent trend at a glance. */
const RECENT_READINGS = 5;

interface ReadingsTableProps {
  measure: RecordedMeasure;
  prefs: Prefs;
}

/**
 * The measure's readings as a compact table, newest first: the recent few, then View all pages
 * through earlier ones. A time is shown only on a day (in the user's timezone) with more than one
 * reading. Each reading's ⋯ menu corrects it in place or removes it after a confirm.
 */
export function ReadingsTable({ measure, prefs }: ReadingsTableProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const { timeZone } = prefs;
  const readings = useInfiniteQuery(readingDaysQuery(useClient(), measure.id, timeZone));
  const all = readingRows(readings.data?.pages.flatMap((page) => page.readings) ?? [], timeZone);
  const failed = readings.isError && !readings.isFetching;
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? all : all.slice(0, RECENT_READINGS);

  // One reading is corrected at a time. Closing its editor, or a remove confirm, returns focus to
  // its ⋯ button; removing it, to the section heading, as the reading is gone.
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ReadingRow | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [focusOn, setFocusOn] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const menuButton = useRef<HTMLButtonElement | null>(null);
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
  // Each row's ⋯ button, to return focus to; focused on mount when it is the one to focus.
  const menuButtons = useRef(new Map<string, HTMLButtonElement>());
  const menuButtonRef = (id: string) => (element: HTMLButtonElement | null) => {
    if (!element) {
      menuButtons.current.delete(id);
      return;
    }
    menuButtons.current.set(id, element);
    if (focusOn === id) {
      element.focus();
      setFocusOn(null);
    }
  };

  return (
    <section aria-labelledby="readings-table" className="flex flex-col gap-4">
      <h3 id="readings-table" ref={headingRef} tabIndex={-1} className="text-text-strong text-xl">
        {say({ key: "modules.biometrics.readings.title" })}
      </h3>
      {readings.isSuccess && all.length === 0 && (
        <p className="text-text-muted">{say({ key: "modules.biometrics.readings.empty" })}</p>
      )}
      {all.length > 0 && (
        <table aria-labelledby="readings-table" className="w-full border-collapse text-left">
          <thead className="text-text-muted text-sm">
            <tr className="border-border border-b">
              <th scope="col" className="px-2 py-2 font-semibold">
                {say({ key: "modules.biometrics.readingsTable.date" })}
              </th>
              <th scope="col" className="px-2 py-2 font-semibold">
                {say({ key: "modules.biometrics.readingsTable.value" })}
              </th>
              <th scope="col" className="px-2 py-2 font-semibold">
                {say({ key: "modules.biometrics.readingsTable.note" })}
              </th>
              <th scope="col" className="px-2 py-2">
                <span className="sr-only">
                  {say({ key: "modules.biometrics.readingsTable.actionsColumn" })}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { reading } = row;
              if (correcting === reading.id) {
                return (
                  <tr key={reading.id} className="border-border border-b">
                    <td colSpan={4} className="py-2">
                      <ReadingEditor
                        reading={reading}
                        measure={measure}
                        prefs={prefs}
                        onClose={() => {
                          setCorrecting(null);
                          setFocusOn(reading.id);
                        }}
                      />
                    </td>
                  </tr>
                );
              }
              const value = displayOf(reading).format(reading.value);
              const when = whenOf(row);
              return (
                <tr key={reading.id} className="border-border border-b align-top">
                  <td className="px-2 py-3 tabular-nums">{when}</td>
                  <td className="px-2 py-3">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold tabular-nums">{value}</span>
                      <DefinitionLabel label={definitionLabel(measure, reading)} />
                    </span>
                  </td>
                  <td className="text-text-muted px-2 py-3 break-words">{reading.note}</td>
                  <td className="w-11 py-0.5 text-right">
                    <ActionMenu
                      ref={menuButtonRef(reading.id)}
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
                            menuButton.current = menuButtons.current.get(reading.id) ?? null;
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
      )}
      {removing && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          returnFocusTo={menuButton}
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
      {!expanded && all.length > RECENT_READINGS && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => {
            setExpanded(true);
            setFocusOn(all[RECENT_READINGS]?.reading.id ?? null);
          }}
        >
          {say({ key: "modules.biometrics.readingsTable.viewAll" })}
        </Button>
      )}
      {expanded && readings.hasNextPage && !failed && (
        <Button
          variant="secondary"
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
