import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { Link, useNavigate, useParams } from "react-router";
import type { CustomMeasurement } from "./display.ts";
import { MeasurementForm } from "./measurement-form.tsx";
import { measurementsQuery } from "./measurements-query.ts";
import { MEASUREMENTS_PATH, measurementPath } from "./paths.ts";
import type { BiometricsText } from "./biometrics-text.ts";

/** New custom measurement at `/biometrics/measurements/new`; once created it opens the measurement. */
export function NewMeasurementPage() {
  const navigate = useNavigate();
  return <MeasurementForm onSaved={(id) => void navigate(measurementPath(id))} />;
}

/**
 * Edit one of the user's custom measurements at `/biometrics/measurements/:measurement/edit`; once saved it
 * opens the measurement. A standard measurement, or no measurement of the user's, cannot be edited here.
 */
export function EditMeasurementPage() {
  const text = useText();
  const client = useClient();
  const navigate = useNavigate();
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
            onSaved={(id) => void navigate(measurementPath(id))}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <p>
              {text({
                key: "modules.biometrics.customMeasurement.notFound",
              } satisfies BiometricsText)}
            </p>
            <Link to={MEASUREMENTS_PATH} className="inline-flex min-h-11 items-center">
              {text({ key: "modules.biometrics.measurements" } satisfies BiometricsText)}
            </Link>
          </div>
        )
      }
    </PageLoad>
  );
}
