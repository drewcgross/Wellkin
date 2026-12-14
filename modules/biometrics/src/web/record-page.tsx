import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { useNavigate } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { prefsQuery } from "./readings-query.ts";
import { RecordingForm } from "./recording-form.tsx";
import { OVERVIEW_PATH, measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * New recording at `/biometrics/record`: the recording form, starting with no measures. Once saved
 * it opens the first measure the user filled in.
 */
export function RecordPage() {
  const text = useText();
  const client = useClient();
  const navigate = useNavigate();
  const page = useQueries({
    queries: [measuresQuery(client), prefsQuery(client)],
    combine: ([measures, prefs]): PageQuery<{
      measures: Measure[];
      prefs: NonNullable<typeof prefs.data>;
    }> => {
      const refetch = () => Promise.all([measures.refetch(), prefs.refetch()]);
      if (measures.isSuccess && prefs.isSuccess) {
        return {
          status: "success",
          data: { measures: measures.data.items, prefs: prefs.data },
          refetch,
        };
      }
      return { status: measures.isError || prefs.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ measures, prefs }) => (
        <RecordingForm
          title={text({ key: "modules.biometrics.recording.title" } satisfies BiometricsText)}
          measures={measures}
          prefs={prefs}
          onRecorded={(_recording, { readings: [first] }) => {
            void navigate(first ? measurePath(first.measure) : OVERVIEW_PATH);
          }}
        />
      )}
    </PageLoad>
  );
}
