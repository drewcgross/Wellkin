import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf, RenderText } from "@wellkin/core";
import { PageLoad, type PageQuery, Sheet, toast, useText } from "@wellkin/core/web";
import { useLocation, useNavigate } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { isRecorded, measureName, type RecordedMeasure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingSheetForm, type SheetSetup } from "./recording-sheet-form.tsx";
import { type SheetRequest, sheetRequestOf, withoutSheet } from "./sheet-request.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * The recording sheet, over whichever Biometrics page is showing, while the URL asks for it
 * (`?record=`). Closing it, or saving, leaves the user on that page.
 */
export function RecordingSheet() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const request = sheetRequestOf(new URLSearchParams(search));
  if (!request) return null;
  return (
    <OpenSheet
      // A different request is a new sheet with a fresh draft.
      key={JSON.stringify(request)}
      request={request}
      onClose={() => void navigate({ pathname, search: withoutSheet(search) }, { replace: true })}
    />
  );
}

interface OpenSheetProps {
  request: SheetRequest;
  onClose: () => void;
}

function OpenSheet({ request, onClose }: OpenSheetProps) {
  const text = useText();
  const client = useClient();
  const page = useQueries({
    queries: [measuresQuery(client), prefsQuery(client)],
    combine: ([measures, prefs]): PageQuery<{
      measures: RecordedMeasure[];
      prefs: NonNullable<typeof prefs.data>;
    }> => {
      const refetch = () => Promise.all([measures.refetch(), prefs.refetch()]);
      if (measures.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: { measures: measures.data.items.filter(isRecorded), prefs: prefs.data },
          refetch,
        };
      }
      return { status: measures.isError || prefs.isError ? "error" : "pending", refetch };
    },
  });
  const setup =
    page.status === "success" ? sheetSetup(request, page.data.measures, text) : undefined;

  return (
    <Sheet title={setup?.title ?? text(NEW_RECORDING)} onClose={onClose}>
      <PageLoad query={page}>
        {({ measures, prefs }) => (
          <RecordingSheetForm
            setup={setup ?? sheetSetup(request, measures, text)}
            measures={measures}
            prefs={prefs}
            onRecorded={(recording) => {
              toast.success({
                key: "modules.biometrics.sheet.saved",
                values: { count: recording.readings.length },
              } satisfies BiometricsText);
              onClose();
            }}
          />
        )}
      </PageLoad>
    </Sheet>
  );
}

const NEW_RECORDING: BiometricsText = { key: "modules.biometrics.recording.title" };

/**
 * What each mode puts in the sheet. Empty: no measures, any addable. One measure: just that one,
 * fixed; a measure that can't be recorded (unknown, or derived) opens the empty sheet instead.
 */
function sheetSetup(
  request: SheetRequest,
  measures: readonly RecordedMeasure[],
  text: RenderText,
): SheetSetup {
  if (request.mode === "measure") {
    const measure = measures.find(({ id }) => id === request.measure);
    if (measure) {
      return {
        title: text({
          key: "modules.biometrics.sheet.recordMeasure",
          values: { measure: text(measureName(measure)) },
        } satisfies BiometricsText),
        initial: [measure.id],
        changeable: false,
      };
    }
  }
  return { title: text(NEW_RECORDING), initial: [], changeable: true };
}
