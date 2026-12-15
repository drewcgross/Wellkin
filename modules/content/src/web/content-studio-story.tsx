import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { contentMessages } from "../../messages.ts";
import { OwnersPage } from "./owners-page.tsx";
import { VersionsPage } from "./versions-page.tsx";

// Stories only: the Content Studio's pages under their routes, with a toaster for outcomes.

export const API = "/api/capabilities/system/content";

// A stand-in wellness module's name: this module may not import another module's text.
const renderText = createTextRenderer({
  bundled: { ...coreCatalogue, ...contentMessages, "modules.sleep.name": "Sleep" },
});

export function ContentStudioStory({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      { path: "/system/content", Component: OwnersPage },
      { path: "/system/content/:owner", Component: VersionsPage },
    ],
    { initialEntries: [path] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

export const owner = (id: string, name: string, entries: number) => ({
  owner: id,
  name,
  entries,
  liveVersion: null,
  drafts: 0,
});
