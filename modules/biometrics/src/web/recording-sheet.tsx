import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { RenderText } from "@wellkin/core";
import {
  PageLoad,
  type PageQuery,
  Sheet,
  toast,
  useFocusedTaskOpen,
  useText,
} from "@wellkin/core/web";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { type CheckIn, checkInName, checkInsQuery } from "./check-ins-query.ts";
import { isRecorded, measurementName, type RecordedMeasurement } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingSheetForm, type SheetSetup } from "./recording-sheet-form.tsx";
import { knownMembers } from "./set-command.ts";
import { type SheetRequest, sheetRequestOf, withoutSheet } from "./sheet-request.ts";
import type { BiometricsText, Prefs } from "./biometrics-text.ts";

/**
 * The recording sheet, over whichever Biometrics page is showing, while the URL asks for it
 * (`?record=`). Closing it, or saving, leaves the user on that page. Never over a focused task,
 * which Record leaves while it shows: only a typed address could ask for it there, and the ask is
 * dropped from the address, so the sheet doesn't open on leaving the task.
 */
export function RecordingSheet() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const focusedTaskOpen = useFocusedTaskOpen();
  const request = sheetRequestOf(new URLSearchParams(search));
  const askedOverATask = request !== null && focusedTaskOpen;
  useEffect(() => {
    if (askedOverATask)
      void navigate({ pathname, search: withoutSheet(search) }, { replace: true });
  }, [askedOverATask, navigate, pathname, search]);
  if (!request || focusedTaskOpen) return null;
  return (
    <OpenSheet
      // A different request is a new sheet with a fresh draft.
      key={JSON.stringify(request)}
      request={request}
      onClose={() => void navigate({ pathname, search: withoutSheet(search) }, { replace: true })}
    />
  );
}

interface SheetData {
  /** The recordable measurements. */
  measurements: RecordedMeasurement[];
  prefs: Prefs;
  /** The user's check-ins, when the sheet performs one; otherwise none. */
  checkIns: CheckIn[];
}

interface OpenSheetProps {
  request: SheetRequest;
  onClose: () => void;
}

function OpenSheet({ request, onClose }: OpenSheetProps) {
  const text = useText();
  const client = useClient();
  // Only a check-in needs the check-ins.
  const needsCheckIns = request.mode === "checkIn";
  const page = useQueries({
    queries: [
      measurementsQuery(client),
      prefsQuery(client),
      { ...checkInsQuery(client), enabled: needsCheckIns },
    ],
    combine: ([measurements, prefs, checkIns]): PageQuery<SheetData> => {
      const refetch = () =>
        Promise.all([measurements.refetch(), prefs.refetch(), needsCheckIns && checkIns.refetch()]);
      if (measurements.isSuccess && prefs.isSuccess && (checkIns.isSuccess || !needsCheckIns)) {
        return {
          status: "success",
          data: {
            measurements: measurements.data.items.filter(isRecorded),
            prefs: prefs.data,
            checkIns: checkIns.data?.items ?? [],
          },
          refetch,
        };
      }
      const failed = measurements.isError || prefs.isError || checkIns.isError;
      return { status: failed ? "error" : "pending", refetch };
    },
  });
  const setup = page.status === "success" ? sheetSetup(request, page.data, text) : undefined;

  return (
    <Sheet
      title={setup?.title ?? text(NEW_RECORDING)}
      description={setup?.description}
      onClose={onClose}
    >
      <PageLoad query={page}>
        {(data) => (
          <RecordingSheetForm
            setup={setup ?? sheetSetup(request, data, text)}
            measurements={data.measurements}
            prefs={data.prefs}
            onRecorded={(recording) => {
              toast.success({
                key: "modules.biometrics.sheet.saved",
                values: { count: recording.readings.length },
              } satisfies BiometricsText);
              onClose();
            }}
            onCancel={onClose}
          />
        )}
      </PageLoad>
    </Sheet>
  );
}

const NEW_RECORDING: BiometricsText = { key: "modules.biometrics.recording.title" };
const CHECK_IN_HINT: BiometricsText = { key: "modules.biometrics.sheet.checkInHint" };

/**
 * What each mode puts in the sheet. Empty: no measurements, any addable. One measurement: just that one,
 * fixed, under its name, with no count. A check-in: its recordable measurements in order, which can be
 * added to or removed for this recording without changing the check-in. A measurement or check-in that can't be found (or a derived
 * measurement) opens the empty sheet instead.
 */
function sheetSetup(
  request: SheetRequest,
  { measurements, checkIns }: SheetData,
  text: RenderText,
): SheetSetup {
  if (request.mode === "measurement") {
    const measurement = measurements.find(({ id }) => id === request.measurement);
    if (measurement) {
      return {
        title: text(measurementName(measurement)),
        initial: [measurement.id],
        changeable: false,
        counted: false,
      };
    }
  }
  if (request.mode === "checkIn") {
    const checkIn = checkIns.find(({ id }) => id === request.checkIn);
    if (checkIn) {
      return {
        title: checkInName(checkIn, text),
        description: text(CHECK_IN_HINT),
        initial: knownMembers(checkIn.members, measurements),
        changeable: true,
        counted: true,
      };
    }
  }
  return { title: text(NEW_RECORDING), initial: [], changeable: true, counted: true };
}
