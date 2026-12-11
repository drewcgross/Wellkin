import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { routes } from "./routes.tsx";

// Data mode for its route objects only: no loaders or actions (ADR 0004). TanStack Query owns
// all data.
const router = createBrowserRouter(routes);

const queryClient = new QueryClient();

// Wellness modules' catalogues join core's here as they are registered.
const renderText = createTextRenderer({ bundled: coreCatalogue });

// Dev only: behind `import.meta.env.DEV` (false in a production build) the dynamic import is
// dead code, so dev-tools never reaches the bundle; `pnpm bundle:check` proves it.
const DevTools = import.meta.env.DEV
  ? lazy(() => import("@wellkin/dev-tools").then((m) => ({ default: m.DevTools })))
  : null;

export function App() {
  const app = (
    <TextProvider render={renderText}>
      <RouterProvider router={router} />
      <Toaster />
    </TextProvider>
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
