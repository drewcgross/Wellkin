import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { CheckInEditor } from "./check-in-editor.tsx";
import { type CheckIn, checkInName, checkInsQuery } from "./check-ins-query.ts";
import { knownMembers } from "./set-command.ts";
import { isRecorded, type RecordedMeasure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingForm } from "./recording-form.tsx";
import { OVERVIEW_PATH, measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type Prefs = Parameters<typeof RecordingForm>[0]["prefs"];

interface CheckInData {
  checkIns: CheckIn[];
  /** The measures a check-in can have as members: the recordable ones, never a derived measure. */
  measures: RecordedMeasure[];
  prefs: Prefs;
}

/** The user's check-ins, measures and prefs, which every check-in page needs. */
function useCheckInData(): PageQuery<CheckInData> {
  const client = useClient();
  return useQueries({
    queries: [checkInsQuery(client), measuresQuery(client), prefsQuery(client)],
    combine: ([checkIns, measures, prefs]): PageQuery<CheckInData> => {
      const refetch = () => Promise.all([checkIns.refetch(), measures.refetch(), prefs.refetch()]);
      if (checkIns.isSuccess && measures.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: {
            checkIns: checkIns.data.items,
            measures: measures.data.items.filter(isRecorded),
            prefs: prefs.data,
          },
          refetch,
        };
      }
      const failed = checkIns.isError || measures.isError || prefs.isError;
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
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useParams().checkIn;
  const checkIn = data.checkIns.find((candidate) => candidate.id === id);
  if (checkIn) return children(checkIn);
  return (
    <div className="flex flex-col gap-4">
      <p>{say({ key: "modules.biometrics.checkIns.notFound" })}</p>
      <Link to="/biometrics/check-ins">{say({ key: "modules.biometrics.checkIns.back" })}</Link>
    </div>
  );
}

/**
 * Performs a check-in at `/biometrics/check-ins/:checkIn`: the shared recording form, pre-filled
 * with the check-in's measures. Blank values are not recorded, so a partly filled check-in is one
 * recording of what was filled in; the check-in itself is not part of it.
 */
export function CheckInPage() {
  const text = useText();
  const navigate = useNavigate();
  return (
    <PageLoad query={useCheckInData()}>
      {(data) => (
        <WithCheckIn data={data}>
          {(checkIn) => (
            <RecordingForm
              title={checkInName(checkIn, text)}
              measures={data.measures}
              initial={knownMembers(checkIn.members, data.measures)}
              prefs={data.prefs}
              onRecorded={(_recording, { readings: [first] }) => {
                void navigate(first ? measurePath(first.measure) : OVERVIEW_PATH);
              }}
            />
          )}
        </WithCheckIn>
      )}
    </PageLoad>
  );
}

/** Creates a check-in at `/biometrics/check-ins/new`. */
export function NewCheckInPage() {
  const navigate = useNavigate();
  return (
    <PageLoad query={useCheckInData()}>
      {({ measures }) => (
        <CheckInEditor measures={measures} onSaved={() => void navigate("/biometrics/check-ins")} />
      )}
    </PageLoad>
  );
}

/** Changes a check-in's name and members at `/biometrics/check-ins/:checkIn/edit`. */
export function EditCheckInPage() {
  const navigate = useNavigate();
  return (
    <PageLoad query={useCheckInData()}>
      {(data) => (
        <WithCheckIn data={data}>
          {(checkIn) => (
            <CheckInEditor
              key={checkIn.id}
              checkIn={checkIn}
              measures={data.measures}
              onSaved={() => void navigate("/biometrics/check-ins")}
            />
          )}
        </WithCheckIn>
      )}
    </PageLoad>
  );
}
