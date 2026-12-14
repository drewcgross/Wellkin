import { formatDate, formatTime, quantityDisplay } from "@wellkin/core";
import { ButtonLink, useText } from "@wellkin/core/web";
import { ChevronRight, Plus } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import { asAssessed, type Measure, measureName } from "./display.ts";
import { RECORDINGS_PATH } from "./paths.ts";
import type { Recording } from "./recordings-query.ts";
import { useSheetLinks } from "./sheet-request.ts";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface RecentRecordingsProps {
  recordings: readonly Recording[];
  measures: readonly Measure[];
  prefs: Prefs;
}

/**
 * The user's newest recordings, each leading to the recording history, where it can be reviewed
 * or corrected.
 */
export function RecentRecordings({ recordings, measures, prefs }: RecentRecordingsProps) {
  const text = useText();
  const say = useBiometricsText();
  const titleId = useId();
  const byId = new Map(measures.map((measure) => [measure.id, measure]));
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id={titleId} className="text-text-strong text-2xl">
          {say({ key: "modules.biometrics.overview.recentTitle" })}
        </h2>
        <Link to={RECORDINGS_PATH} className="inline-flex min-h-11 items-center gap-1">
          {say({ key: "modules.biometrics.overview.viewAllRecordings" })}
          <ChevronRight aria-hidden className="size-5" />
        </Link>
      </div>
      <ul className="border-border bg-surface divide-border flex flex-col divide-y rounded-xl border">
        {recordings.map((recording) => {
          const takenAt = new Date(recording.takenAt);
          return (
            <li key={recording.id}>
              <Link
                to={RECORDINGS_PATH}
                className="text-text hover:bg-selected/50 flex min-h-11 flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-3 no-underline"
              >
                <span className="text-text-strong font-bold tabular-nums">
                  {say({
                    key: "modules.biometrics.recordings.when",
                    values: {
                      date: formatDate(takenAt, prefs.timeZone),
                      time: formatTime(takenAt, prefs.timeZone),
                    },
                  })}
                </span>
                {recording.readings.map((reading) => {
                  const measure = byId.get(reading.measure);
                  if (!measure) return null;
                  return (
                    <span key={reading.id} className="flex gap-2">
                      <span className="text-text-muted">{text(measureName(measure))}</span>
                      <span className="font-semibold tabular-nums">
                        {quantityDisplay(asAssessed(measure, reading), prefs.unitSystem).format(
                          reading.value,
                        )}
                      </span>
                    </span>
                  );
                })}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Before the first reading: where the recent recordings will be, an invitation to record one. */
export function FirstReadingInvitation() {
  const record = useSheetLinks()({ mode: "empty" });
  const say = useBiometricsText();
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="border-border bg-surface flex flex-col items-start gap-3 rounded-xl border p-6"
    >
      <h2 id={titleId} className="text-text-strong text-2xl">
        {say({ key: "modules.biometrics.overview.firstReadingTitle" })}
      </h2>
      <p className="text-text-muted">
        {say({ key: "modules.biometrics.overview.firstReadingIntro" })}
      </p>
      <ButtonLink to={record}>
        <Plus aria-hidden className="size-5" />
        {say({ key: "modules.biometrics.overview.recordFirst" })}
      </ButtonLink>
    </section>
  );
}
