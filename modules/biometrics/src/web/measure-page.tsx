import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Link, useNavigate, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import type { CustomMeasure } from "./display.ts";
import { MeasureForm } from "./measure-form.tsx";
import { measuresQuery } from "./measures-query.ts";
import { MEASURES_PATH, measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/** New custom measure at `/biometrics/measures/new`; once created it opens the measure. */
export function NewMeasurePage() {
  const navigate = useNavigate();
  return <MeasureForm onSaved={(id) => void navigate(measurePath(id))} />;
}

/**
 * Edit one of the user's custom measures at `/biometrics/measures/:measure/edit`; once saved it
 * opens the measure. A standard measure, or no measure of the user's, cannot be edited here.
 */
export function EditMeasurePage() {
  const text = useText();
  const client = useClient();
  const navigate = useNavigate();
  const { measure: measureId } = useParams();
  const measures = useQuery(measuresQuery(client));
  const page: PageQuery<CustomMeasure | null> = measures.isSuccess
    ? {
        status: "success",
        data:
          measures.data.items.find(
            (measure): measure is CustomMeasure =>
              measure.origin === "custom" && measure.id === measureId,
          ) ?? null,
        refetch: measures.refetch,
      }
    : { status: measures.isError ? "error" : "pending", refetch: measures.refetch };

  return (
    <PageLoad query={page}>
      {(measure) =>
        measure ? (
          // Keyed by version, so a reload after a conflict starts from the newer measure.
          <MeasureForm
            key={measure.version}
            measure={measure}
            onSaved={(id) => void navigate(measurePath(id))}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <p>
              {text({ key: "modules.biometrics.customMeasure.notFound" } satisfies BiometricsText)}
            </p>
            <Link to={MEASURES_PATH} className="inline-flex min-h-11 items-center">
              {text({ key: "modules.biometrics.measures" } satisfies BiometricsText)}
            </Link>
          </div>
        )
      }
    </PageLoad>
  );
}
