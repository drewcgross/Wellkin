import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, TextLink, useLeaveTask, useText } from "@wellkin/core/web";
import { useParams } from "react-router";
import type { CustomMeasurement } from "./display.ts";
import { MeasurementForm } from "./measurement-form.tsx";
import { measurementsQuery } from "./measurements-query.ts";
import { MEASUREMENTS_PATH, measurementPath } from "./paths.ts";
import type { BiometricsText } from "./biometrics-text.ts";

/**
 * New custom measurement at `/biometrics/measurements/new`, a focused task; once created it opens the
 * measurement.
 */
export function NewMeasurementPage() {
  const leave = useLeaveTask();
  return <MeasurementForm onSaved={(id) => leave(measurementPath(id))} />;
}

/**
 * Edit one of the user's custom measurements at `/biometrics/measurements/:measurement/edit`; once saved it
 * opens the measurement. A standard measurement, or no measurement of the user's, cannot be edited here.
 */
export function EditMeasurementPage() {
  const text = useText();
  const client = useClient();
  const leave = useLeaveTask();
  const { measurement: measurementId } = useParams();
  const measurements = useQuery(measurementsQuery(client));
  const page: PageQuery<CustomMeasurement | null> = measurements.isSuccess
    ? {
        status: "success",
        data:
          measurements.data.items.find(
            (measurement): measurement is CustomMeasurement =>
              measurement.origin === "custom" && measurement.id === measurementId,
          ) ?? null,
        refetch: measurements.refetch,
      }
    : { status: measurements.isError ? "error" : "pending", refetch: measurements.refetch };

  return (
    <PageLoad query={page}>
      {(measurement) =>
        measurement ? (
          // Keyed by version, so a reload after a conflict starts from the newer measurement.
          <MeasurementForm
            key={measurement.version}
            measurement={measurement}
            onSaved={(id) => leave(measurementPath(id))}
          />
        ) : (
          <div className="flex flex-col items-start gap-2">
            <p>
              {text({
                key: "modules.biometrics.customMeasurement.notFound",
              } satisfies BiometricsText)}
            </p>
            <TextLink to={MEASUREMENTS_PATH}>
              {text({ key: "modules.biometrics.measurements" } satisfies BiometricsText)}
            </TextLink>
          </div>
        )
      }
    </PageLoad>
  );
}
