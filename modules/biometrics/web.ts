// Public entrypoint (@wellkin/biometrics/web): the module's web manifest. Only the SPA's
// composition root imports it; the page itself loads lazily.
import type { WebModule } from "@wellkin/core/web";
import { Activity } from "lucide-react";
import { biometricsMessages } from "./messages.ts";

export const biometricsWeb: WebModule = {
  id: "biometrics",
  nav: { path: "/biometrics", icon: Activity, label: "modules.biometrics.name" },
  routes: [
    {
      path: "/biometrics/:measure?",
      lazy: async () => ({
        Component: (await import("./src/web/biometrics-page.tsx")).BiometricsPage,
      }),
    },
  ],
  messages: biometricsMessages,
};
