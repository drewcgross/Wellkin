import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  type FocusedTaskBack,
  PageLoad,
  type PageQuery,
  useLeaveTask,
  useTaskOrigin,
} from "@wellkin/core/web";
import type { ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router";
import { CheckInEditor } from "./check-in-editor.tsx";
import { type CheckIn, checkInsQuery } from "./check-ins-query.ts";
import { isRecorded, type RecordedMeasurement } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { CHECK_INS_PATH } from "./paths.ts";
import { withSheet } from "./sheet-request.ts";
import { type BiometricsText, type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface CheckInData {
  checkIns: CheckIn[];
  /** The measurements a check-in can have as members: the recordable ones, never a derived measurement. */
  measurements: RecordedMeasurement[];
  prefs: Prefs;
}

/** The user's check-ins, measurements and prefs, which every check-in page needs. */
function useCheckInData(): PageQuery<CheckInData> {
  const client = useClient();
  return useQueries({
    queries: [checkInsQuery(client), measurementsQuery(client), prefsQuery(client)],
    combine: ([checkIns, measurements, prefs]): PageQuery<CheckInData> => {
      const refetch = () =>
        Promise.all([checkIns.refetch(), measurements.refetch(), prefs.refetch()]);
      if (checkIns.isSuccess && measurements.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: {
            checkIns: checkIns.data.items,
            measurements: measurements.data.items.filter(isRecorded),
            prefs: prefs.data,
          },
          refetch,
        };
      }
      const failed = checkIns.isError || measurements.isError || prefs.isError;
      return { status: failed ? "error" : "pending", refetch };
    },
  });
}

/** The check-in named in the route, or a way back when it no longer exists. */
function WithCheckIn({
  data,
  children,
}: {
  data: CheckInData;
  children: (checkIn: CheckIn) => ReactNode;
}) {
  const say = useBiometricsText();
  const id = useParams().checkIn;
  const checkIn = data.checkIns.find((candidate) => candidate.id === id);
  if (checkIn) return children(checkIn);
  return (
    <div className="flex flex-col gap-4">
      <p>{say({ key: "modules.biometrics.checkIns.notFound" })}</p>
      <Link to={CHECK_INS_PATH}>{say({ key: "modules.biometrics.checkIns.back" })}</Link>
    </div>
  );
}

/**
 * `/biometrics/check-ins/:checkIn` performs the check-in: it shows the check-ins with the recording
 * sheet open for it, so the check-in's own address is a link that starts it.
 */
export function OpenCheckIn() {
  const checkIn = useParams().checkIn ?? "";
  return (
    <Navigate
      replace
      to={{ pathname: CHECK_INS_PATH, search: withSheet("", { mode: "checkIn", checkIn }) }}
    />
  );
}

/** Where a check-in's editor returns when opened from its address alone: the check-ins. */
const GROUPS: FocusedTaskBack = {
  to: CHECK_INS_PATH,
  label: { key: "modules.biometrics.tabs.groups" } satisfies BiometricsText,
};

/**
 * Creates a check-in at `/biometrics/check-ins/new`, a focused task. Cancel returns to where it
 * was started; once saved, the check-in shows among the others on Groups.
 */
export function NewCheckInPage() {
  const leave = useLeaveTask();
  const back = useTaskOrigin(GROUPS);
  return (
    <PageLoad query={useCheckInData()}>
      {({ measurements }) => (
        <CheckInEditor measurements={measurements} back={back} onSaved={() => leave(GROUPS)} />
      )}
    </PageLoad>
  );
}

/**
 * Changes a check-in's name and members at `/biometrics/check-ins/:checkIn/edit`, a focused task
 * that returns to where it was started, on Cancel or once saved.
 */
export function EditCheckInPage() {
  const leave = useLeaveTask();
  const back = useTaskOrigin(GROUPS);
  return (
    <PageLoad query={useCheckInData()}>
      {(data) => (
        <WithCheckIn data={data}>
          {(checkIn) => (
            <CheckInEditor
              key={checkIn.id}
              checkIn={checkIn}
              measurements={data.measurements}
              back={back}
              onSaved={() => leave(back)}
            />
          )}
        </WithCheckIn>
      )}
    </PageLoad>
  );
}
