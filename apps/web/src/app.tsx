import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { createBrowserRouter, RouterProvider } from "react-router";
import { Home } from "./home/home.tsx";

// Data mode for its route objects only: no loaders or actions (ADR 0004). TanStack Query owns
// all data.
const router = createBrowserRouter([{ path: "/", Component: Home }]);

const queryClient = new QueryClient();

// Wellness modules' catalogues join core's here as they are registered.
const renderText = createTextRenderer({ bundled: coreCatalogue });

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TextProvider render={renderText}>
        <RouterProvider router={router} />
        <Toaster />
      </TextProvider>
    </QueryClientProvider>
  );
}
