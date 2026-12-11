import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider } from "@wellkin/client";
import { createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { createBrowserRouter, RouterProvider } from "react-router";
import { client } from "./api.ts";
import { appCatalogue } from "../modules.ts";
import { routes } from "./routes.tsx";

// Data mode for its route objects only: no loaders or actions (ADR 0004). TanStack Query owns
// all data.
const router = createBrowserRouter(routes);

const queryClient = new QueryClient();

const renderText = createTextRenderer({ bundled: appCatalogue });

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ClientProvider client={client}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}
