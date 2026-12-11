import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { measureList } from "../../seed.ts";
import { BiometricsPage } from "./biometrics-page.tsx";

const LIST_MEASURES = "/api/capabilities/modules/biometrics/listMeasures";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [{ path: "/biometrics/:measure?", Component: BiometricsPage }],
    {
      initialEntries: [path],
    },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Biometrics/Page",
  component: RoutedPage,
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST_MEASURES, () => HttpResponse.json({ ok: true, value: measureList() })));
  },
});

export const MeasureSelected = meta.story({
  args: { path: "/biometrics/body-fat" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Biometrics" });
    const list = canvas.getByRole("navigation", { name: "Measures" });
    const links = within(list).getAllByRole("link");
    await expect(links.map((link) => link.textContent)).toEqual(["Weight", "Body fat", "Waist"]);

    const active = within(list).getByRole("link", { name: "Body fat" });
    await expect(active).toHaveAttribute("aria-current", "page");
    await expect(active).toHaveClass("bg-selected/50", "before:bg-primary");
    const weight = within(list).getByRole("link", { name: "Weight" });
    await expect(weight).not.toHaveAttribute("aria-current");
    await expect(weight).not.toHaveClass("bg-selected/50");
    await expect(canvas.getByRole("heading", { level: 2, name: "Body fat" })).toBeVisible();
  },
});

// The rail links to /biometrics, which opens the catalogue's first measure.
export const OpensFirstMeasure = meta.story({
  args: { path: "/biometrics" },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("link", { name: "Weight" });
    await expect(weight).toHaveAttribute("aria-current", "page");
  },
});

export const LoadFailed = meta.story({
  args: { path: "/biometrics/weight" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_MEASURES, () =>
        HttpResponse.json(
          { ok: false, error: { code: "internal", message: "Boom" } },
          { status: 500 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Couldn't load this page" }),
    ).toBeVisible();
  },
});
