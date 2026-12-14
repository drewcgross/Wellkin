import type { DescriptorOf } from "@wellkin/core";
import { ButtonLink, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import type { BiometricsMessages } from "../../messages.ts";
import { measureName, type RecordedMeasure } from "./display.ts";
import { useSheetLink } from "./sheet-request.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/** "Record <measure>": opens the recording sheet with just that measure, over the current page. */
export function RecordMeasureLink({ measure }: { measure: RecordedMeasure }) {
  const text = useText();
  const to = useSheetLink({ mode: "measure", measure: measure.id });
  return (
    <ButtonLink to={to} className="self-start">
      <Plus aria-hidden className="size-5" />
      {text({
        key: "modules.biometrics.sheet.recordMeasure",
        values: { measure: text(measureName(measure)) },
      } satisfies BiometricsText)}
    </ButtonLink>
  );
}
