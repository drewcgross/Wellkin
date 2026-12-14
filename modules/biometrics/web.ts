// Public entrypoint (@wellkin/biometrics/web): the module's web manifest. Only the SPA's
// composition root imports it; the page and the dashboard card load lazily.
import type { WebModule } from "@wellkin/core/web";
import { Activity } from "lucide-react";
import { lazy } from "react";
import { biometricsMessages } from "./messages.ts";

export const biometricsWeb: WebModule = {
  id: "biometrics",
  nav: { path: "/biometrics", icon: Activity, label: "modules.biometrics.name" },
  routes: [
    {
      path: "/biometrics/record",
      lazy: async () => ({
        Component: (await import("./src/web/record-page.tsx")).RecordPage,
      }),
    },
    {
      path: "/biometrics/check-ins",
      lazy: async () => ({
        Component: (await import("./src/web/check-ins-page.tsx")).CheckInsPage,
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
      // These rank above `:measure`, so no measure may have the id `tracking-groups`.
      path: "/biometrics/tracking-groups",
      lazy: async () => ({
        Component: (await import("./src/web/tracking-groups-page.tsx")).TrackingGroupsPage,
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
    {
      // Ranks above `:measure`, so no measure may have the id `recordings`.
      path: "/biometrics/recordings",
      lazy: async () => ({
        Component: (await import("./src/web/recordings-page.tsx")).RecordingsPage,
      }),
    },
    {
      // Ranks above `:measure`, so no measure may have the id `measures`.
      path: "/biometrics/measures/new",
      lazy: async () => ({
        Component: (await import("./src/web/measure-page.tsx")).NewMeasurePage,
      }),
    },
    {
      path: "/biometrics/measures/:measureId",
      lazy: async () => ({
        Component: (await import("./src/web/measure-page.tsx")).EditMeasurePage,
      }),
    },
    {
      path: "/biometrics/:measure?",
      lazy: async () => ({
        Component: (await import("./src/web/biometrics-page.tsx")).BiometricsPage,
      }),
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
