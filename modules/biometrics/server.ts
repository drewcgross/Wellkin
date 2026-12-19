// Public entrypoint (@wellkin/biometrics/server): the module's server manifest. Only composition
// roots import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { biometricsMessages } from "./messages.ts";
import { biometricsMetadata } from "./src/messages-metadata.ts";
import { type BiometricsConfig, configuredMeasurements } from "./src/catalogue.ts";
import { changeMeasurementDefinition } from "./src/server/change-measurement-definition.ts";
import { createMeasurement } from "./src/server/create-measurement.ts";
import { createTrackingGroup } from "./src/server/create-tracking-group.ts";
import { deleteTrackingGroup } from "./src/server/delete-tracking-group.ts";
import { editTrackingGroup } from "./src/server/edit-tracking-group.ts";
import { reorderTrackingGroups } from "./src/server/reorder-tracking-groups.ts";
import { deleteReading } from "./src/server/delete-reading.ts";
import { deleteRecording } from "./src/server/delete-recording.ts";
import { editMeasurement } from "./src/server/edit-measurement.ts";
import { createCheckIn } from "./src/server/create-check-in.ts";
import { deleteCheckIn } from "./src/server/delete-check-in.ts";
import { editCheckIn } from "./src/server/edit-check-in.ts";
import { editReading } from "./src/server/edit-reading.ts";
import { editRecording } from "./src/server/edit-recording.ts";
import { getDerivedValue } from "./src/server/get-derived-value.ts";
import { getReading } from "./src/server/get-reading.ts";
import { listCheckIns } from "./src/server/list-check-ins.ts";
import { getOverviewSource } from "./src/server/get-overview-source.ts";
import { getRecording } from "./src/server/get-recording.ts";
import { listMeasurements } from "./src/server/list-measurements.ts";
import { listReadings } from "./src/server/list-readings.ts";
import { listRecordings } from "./src/server/list-recordings.ts";
import { listTrackingGroups } from "./src/server/list-tracking-groups.ts";
import { biometricsMetrics, metricValues } from "./src/server/metric-values.ts";
import { recordReadings } from "./src/server/record-readings.ts";
import { listUserMetrics } from "./src/server/user-metrics.ts";
import { reorderCheckIns } from "./src/server/reorder-check-ins.ts";
import { setOverviewSource } from "./src/server/set-overview-source.ts";
import { syncMeasurements } from "./src/server/sync-measurements.ts";

export type { BiometricsConfig } from "./src/catalogue.ts";

/** The Biometrics server manifest with the deployment's config applied. Throws on bad config. */
export function createBiometricsServer(config: BiometricsConfig = {}): ServerModule {
  const measurements = configuredMeasurements(config);
  return {
    id: "biometrics",
    name: "modules.biometrics.name",
    schema: "mod_biometrics",
    migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
    afterMigrate: (db) => syncMeasurements(db, measurements),
    capabilities: [
      listMeasurements(measurements),
      createMeasurement,
      editMeasurement,
      changeMeasurementDefinition,
      recordReadings(measurements),
      listReadings(measurements),
      getReading(measurements),
      listRecordings,
      getRecording,
      editReading(measurements),
      editRecording,
      deleteReading(measurements),
      deleteRecording,
      metricValues(measurements),
      listUserMetrics,
      listCheckIns(measurements),
      createCheckIn(measurements),
      editCheckIn(measurements),
      reorderCheckIns(measurements),
      deleteCheckIn(measurements),
      getDerivedValue,
      listTrackingGroups,
      createTrackingGroup(measurements),
      editTrackingGroup(measurements),
      reorderTrackingGroups,
      deleteTrackingGroup,
      getOverviewSource,
      setOverviewSource,
    ],
    metrics: biometricsMetrics(measurements),
    userMetrics: listUserMetrics.id,
    messages: biometricsMessages,
    messageMetadata: biometricsMetadata,
  };
}

/** The manifest with the catalogue's default limits. */
export const biometricsServer = createBiometricsServer();
