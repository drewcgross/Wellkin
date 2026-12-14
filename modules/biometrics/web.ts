// Public entrypoint (@wellkin/biometrics/web): the module's web manifest. Only the SPA's
// composition root imports it; its pages and the dashboard card load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Activity } from "lucide-react";
import { lazy } from "react";
import { biometricsMessages } from "./messages.ts";

export const biometricsWeb: WebModule = {
  id: "biometrics",
  nav: { path: "/biometrics", icon: Activity, label: "modules.biometrics.name" },
  routes: [
    {
      // Every Biometrics page renders inside the module's tabs.
      path: "/biometrics",
      lazy: async () => ({
        Component: (await import("./src/web/biometrics-layout.tsx")).BiometricsLayout,
      }),
      children: [
        {
          path: "/biometrics",
          lazy: async () => ({
            Component: (await import("./src/web/overview-page.tsx")).OverviewPage,
          }),
        },
        {
          path: "/biometrics/measures/new",
          lazy: async () => ({
            Component: (await import("./src/web/measure-page.tsx")).NewMeasurePage,
          }),
        },
        {
          path: "/biometrics/measures/:measure/edit",
          lazy: async () => ({
            Component: (await import("./src/web/measure-page.tsx")).EditMeasurePage,
          }),
        },
        {
          // Ranks below `measures/new`, so no measure may have the id `new`.
          path: "/biometrics/measures/:measure?",
          lazy: async () => ({
            Component: (await import("./src/web/measures-page.tsx")).MeasuresPage,
          }),
        },
        {
          path: "/biometrics/recordings",
          lazy: async () => ({
            Component: (await import("./src/web/recordings-page.tsx")).RecordingsPage,
          }),
        },
        {
          path: "/biometrics/record",
          lazy: async () => ({
            Component: (await import("./src/web/record-page.tsx")).RecordPage,
          }),
        },
        {
          path: "/biometrics/check-ins",
          lazy: async () => ({
            Component: (await import("./src/web/check-ins-and-tracking-groups-page.tsx"))
              .CheckInsAndTrackingGroupsPage,
          }),
        },
        {
          path: "/biometrics/check-ins/new",
          lazy: async () => ({
            Component: (await import("./src/web/check-in-page.tsx")).NewCheckInPage,
          }),
        },
        {
          path: "/biometrics/check-ins/:checkIn",
          lazy: async () => ({
            Component: (await import("./src/web/check-in-page.tsx")).CheckInPage,
          }),
        },
        {
          path: "/biometrics/check-ins/:checkIn/edit",
          lazy: async () => ({
            Component: (await import("./src/web/check-in-page.tsx")).EditCheckInPage,
          }),
        },
        {
          path: "/biometrics/tracking-groups",
          lazy: async () => ({
            Component: (await import("./src/web/check-ins-and-tracking-groups-page.tsx"))
              .CheckInsAndTrackingGroupsPage,
          }),
        },
        {
          path: "/biometrics/tracking-groups/new",
          lazy: async () => ({
            Component: (await import("./src/web/tracking-group-page.tsx")).TrackingGroupPage,
          }),
        },
        {
          path: "/biometrics/tracking-groups/:group/edit",
          lazy: async () => ({
            Component: (await import("./src/web/tracking-group-page.tsx")).TrackingGroupPage,
          }),
        },
      ],
    },
  ],
  cards: [
    {
      id: "measures",
      title: "modules.biometrics.name",
      component: lazy(async () => ({
        default: (await import("./src/web/biometrics-card.tsx")).BiometricsCard,
      })),
    },
  ],
  messages: biometricsMessages,
};
