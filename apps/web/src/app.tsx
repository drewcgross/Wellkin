import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider } from "@wellkin/client";
import { systemClock } from "@wellkin/core";
import { ClockProvider, Toaster } from "@wellkin/core/web";
import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { client } from "./api.ts";
// PROTOTYPE (CMS): overrides from the in-memory CMS sit in front of the bundled catalogue.
import { CmsTextProvider } from "./prototype-cms/cms-store.tsx";
import { InPlaceDock } from "./prototype-cms/variant-in-place.tsx";
import { routes } from "./routes.tsx";

// Data mode for its route objects only: no loaders or actions (ADR 0004). TanStack Query owns
// all data.
const router = createBrowserRouter(routes);

const queryClient = new QueryClient();

// Dev only: behind `import.meta.env.DEV` (false in a production build) the dynamic import is
// dead code, so dev-tools never reaches the bundle; `pnpm bundle:check` proves it.
const DevTools = import.meta.env.DEV
  ? lazy(() => import("@wellkin/dev-tools").then((m) => ({ default: m.DevTools })))
  : null;

export function App() {
  const app = (
    <ClientProvider client={client}>
      <ClockProvider clock={systemClock}>
        <CmsTextProvider>
          <RouterProvider router={router} />
          <Toaster />
          <InPlaceDock />
        </CmsTextProvider>
      </ClockProvider>
    </ClientProvider>
  );
  return (
    <QueryClientProvider client={queryClient}>
      {DevTools ? (
        <Suspense fallback={null}>
          <DevTools queryClient={queryClient} navigate={(to) => router.navigate(to)}>
            {app}
          </DevTools>
        </Suspense>
      ) : (
        app
      )}
    </QueryClientProvider>
  );
}
