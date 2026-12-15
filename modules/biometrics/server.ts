// Public entrypoint (@wellkin/biometrics/server): the module's server manifest. Only composition
// roots import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { biometricsMessages } from "./messages.ts";
import { biometricsMetadata } from "./src/messages-metadata.ts";
import { type BiometricsConfig, configuredMeasures } from "./src/catalogue.ts";
import { changeMeasureDefinition } from "./src/server/change-measure-definition.ts";
import { createMeasure } from "./src/server/create-measure.ts";
import { createTrackingGroup } from "./src/server/create-tracking-group.ts";
import { deleteTrackingGroup } from "./src/server/delete-tracking-group.ts";
import { editTrackingGroup } from "./src/server/edit-tracking-group.ts";
import { reorderTrackingGroups } from "./src/server/reorder-tracking-groups.ts";
import { deleteReading } from "./src/server/delete-reading.ts";
import { deleteRecording } from "./src/server/delete-recording.ts";
import { editMeasure } from "./src/server/edit-measure.ts";
import { createCheckIn } from "./src/server/create-check-in.ts";
import { deleteCheckIn } from "./src/server/delete-check-in.ts";
import { editCheckIn } from "./src/server/edit-check-in.ts";
import { editReading } from "./src/server/edit-reading.ts";
import { editRecording } from "./src/server/edit-recording.ts";
import { getDerivedValue } from "./src/server/get-derived-value.ts";
import { getReading } from "./src/server/get-reading.ts";
import { listCheckIns } from "./src/server/list-check-ins.ts";
import { getRecording } from "./src/server/get-recording.ts";
import { listMeasures } from "./src/server/list-measures.ts";
import { listReadings } from "./src/server/list-readings.ts";
import { listRecordings } from "./src/server/list-recordings.ts";
import { listTrackingGroups } from "./src/server/list-tracking-groups.ts";
import { biometricsMetrics, metricValues } from "./src/server/metric-values.ts";
import { recordReadings } from "./src/server/record-readings.ts";
import { listUserMetrics } from "./src/server/user-metrics.ts";
import { reorderCheckIns } from "./src/server/reorder-check-ins.ts";
import { syncMeasures } from "./src/server/sync-measures.ts";

export type { BiometricsConfig } from "./src/catalogue.ts";

/** The Biometrics server manifest with the deployment's config applied. Throws on bad config. */
export function createBiometricsServer(config: BiometricsConfig = {}): ServerModule {
  const measures = configuredMeasures(config);
  return {
    id: "biometrics",
    name: "modules.biometrics.name",
    schema: "mod_biometrics",
    migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
    afterMigrate: (db) => syncMeasures(db, measures),
    capabilities: [
      listMeasures(measures),
      createMeasure,
      editMeasure,
      changeMeasureDefinition,
      recordReadings(measures),
      listReadings(measures),
      getReading(measures),
      listRecordings,
      getRecording,
      editReading(measures),
      editRecording,
      deleteReading(measures),
      deleteRecording,
      metricValues(measures),
      listUserMetrics,
      listCheckIns(measures),
      createCheckIn(measures),
      editCheckIn(measures),
      reorderCheckIns(measures),
      deleteCheckIn(measures),
      getDerivedValue,
      listTrackingGroups,
      createTrackingGroup(measures),
      editTrackingGroup(measures),
      reorderTrackingGroups,
      deleteTrackingGroup,
    ],
    metrics: biometricsMetrics(measures),
    userMetrics: listUserMetrics.id,
    messages: biometricsMessages,
    messageMetadata: biometricsMetadata,
  };
}

/** The manifest with the catalogue's default limits. */
export const biometricsServer = createBiometricsServer();
