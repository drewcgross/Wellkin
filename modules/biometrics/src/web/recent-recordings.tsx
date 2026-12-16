import { ButtonLink, TextLink } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import type { Measurement } from "./display.ts";
import { RECORDINGS_PATH } from "./paths.ts";
import { RecordingRow } from "./recording-row.tsx";
import type { Recording } from "./recordings-query.ts";
import { useSheetLinks } from "./sheet-request.ts";
import { type Prefs, useBiometricsText, useTakenOn } from "./biometrics-text.ts";

interface RecentRecordingsProps {
  recordings: readonly Recording[];
  measurements: readonly Measurement[];
  prefs: Prefs;
}

/**
 * The user's newest recordings, each leading to the recording history, where it can be reviewed
 * or corrected.
 */
export function RecentRecordings({ recordings, measurements, prefs }: RecentRecordingsProps) {
  const say = useBiometricsText();
  const titleId = useId();
  const takenOn = useTakenOn(prefs.timeZone);
  const byId = new Map(measurements.map((measurement) => [measurement.id, measurement]));
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id={titleId} className="text-text-strong text-2xl">
          {say({ key: "modules.biometrics.overview.recentTitle" })}
        </h2>
        <TextLink to={RECORDINGS_PATH} chevron>
          {say({ key: "modules.biometrics.overview.viewHistory" })}
        </TextLink>
      </div>
      <ul className="card divide-border flex flex-col divide-y">
        {recordings.map((recording) => (
          <li key={recording.id}>
            <Link
              to={RECORDINGS_PATH}
              className="text-text hover:bg-selected/50 group block min-h-11 px-4 py-3 no-underline"
            >
              <RecordingRow
                recording={recording}
                measurements={byId}
                prefs={prefs}
                when={takenOn(recording.takenAt)}
              />
            </Link>
          </li>
        ))}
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
    <section aria-labelledby={titleId} className="card flex flex-col items-start gap-3 p-6">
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
