// Public entrypoint (@wellkin/biometrics/web): the module's web manifest. Only the SPA's
// composition root imports it; its pages and the dashboard card load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Activity } from "lucide-react";
import { lazy } from "react";
import { biometricsMessages } from "./messages.ts";
import { biometricsMetadata } from "./src/messages-metadata.ts";
import {
  CHECK_INS_PATH,
  checkInPath,
  editCheckInPath,
  editMeasurementPath,
  editTrackingGroupPath,
  MEASUREMENTS_PATH,
  measurementPath,
  NEW_CHECK_IN_PATH,
  NEW_MEASUREMENT_PATH,
  NEW_TRACKING_GROUP_PATH,
  OVERVIEW_PATH,
  RECORDINGS_PATH,
  TRACKING_GROUPS_PATH,
} from "./src/web/paths.ts";

export const biometricsWeb: WebModule = {
  id: "biometrics",
  nav: { path: OVERVIEW_PATH, icon: Activity, label: "modules.biometrics.name" },
  routes: [
    {
      // Every Biometrics page renders inside the module's tabs.
      path: OVERVIEW_PATH,
      lazy: async () => ({
        Component: (await import("./src/web/biometrics-layout.tsx")).BiometricsLayout,
      }),
      children: [
        {
          path: OVERVIEW_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/overview-page.tsx")).OverviewPage,
          }),
        },
        {
          path: NEW_MEASUREMENT_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/measurement-page.tsx")).NewMeasurementPage,
          }),
        },
        {
          path: editMeasurementPath(":measurement"),
          lazy: async () => ({
            Component: (await import("./src/web/measurement-page.tsx")).EditMeasurementPage,
          }),
        },
        {
          // Ranks below `measurements/new`, so no measurement may have the id `new`.
          path: measurementPath(":measurement?"),
          lazy: async () => ({
            Component: (await import("./src/web/measurements-page.tsx")).MeasurementsPage,
          }),
        },
        {
          path: RECORDINGS_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/recordings-page.tsx")).RecordingsPage,
          }),
        },
        {
          path: CHECK_INS_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/check-ins-and-tracking-groups-page.tsx"))
              .CheckInsAndTrackingGroupsPage,
          }),
        },
        {
          path: NEW_CHECK_IN_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/check-in-page.tsx")).NewCheckInPage,
          }),
        },
        {
          path: checkInPath(":checkIn"),
          lazy: async () => ({
            Component: (await import("./src/web/check-in-page.tsx")).OpenCheckIn,
          }),
        },
        {
          path: editCheckInPath(":checkIn"),
          lazy: async () => ({
            Component: (await import("./src/web/check-in-page.tsx")).EditCheckInPage,
          }),
        },
        {
          path: TRACKING_GROUPS_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/check-ins-and-tracking-groups-page.tsx"))
              .CheckInsAndTrackingGroupsPage,
          }),
        },
        {
          path: NEW_TRACKING_GROUP_PATH,
          lazy: async () => ({
            Component: (await import("./src/web/tracking-group-page.tsx")).TrackingGroupPage,
          }),
        },
        {
          path: editTrackingGroupPath(":group"),
          lazy: async () => ({
            Component: (await import("./src/web/tracking-group-page.tsx")).TrackingGroupPage,
          }),
        },
      ],
    },
  ],
  cards: [
    {
      id: "measurements",
      title: "modules.biometrics.name",
      viewAll: {
        path: MEASUREMENTS_PATH,
        label: "modules.biometrics.overview.viewAllMeasurements",
      },
      component: lazy(async () => ({
        default: (await import("./src/web/biometrics-card.tsx")).BiometricsCard,
      })),
    },
  ],
  messages: biometricsMessages,
  messageMetadata: biometricsMetadata,
};
