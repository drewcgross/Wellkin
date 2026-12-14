import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { biometricsMessages } from "../../messages.ts";
import { checkInOf, measureList, providedCheckIns } from "../../seed.ts";
import { CheckInsPage } from "./check-ins-page.tsx";

const API = "/api/capabilities/modules/biometrics";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function RoutedCheckInsPage() {
  const router = createMemoryRouter(
    [
      { path: "/biometrics/check-ins", Component: CheckInsPage },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/biometrics/check-ins"] },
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

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const provided = providedCheckIns();
const [daily, weekly, recovery] = provided;

/** What the stories' API received, reset by `api` before each story. */
const sent: { reorder: unknown[]; delete: unknown[] } = { reorder: [], delete: [] };

function api(checkIns = provided) {
  sent.reorder = [];
  sent.delete = [];
  return [
    http.post(`${API}/listMeasures`, () => ok(measureList())),
    http.post(`${API}/listCheckIns`, () => ok({ items: checkIns })),
    http.post(`${API}/reorderCheckIns`, async ({ request }) => {
      sent.reorder.push(await request.json());
      return ok({ items: checkIns });
    }),
    http.post(`${API}/deleteCheckIn`, async ({ request }) => {
      sent.delete.push(await request.json());
      return ok({ id: weekly?.id, version: 2 });
    }),
  ];
}

const meta = preview.meta({
  title: "Biometrics/Check-ins",
  component: RoutedCheckInsPage,
  beforeEach: () => () => toast.dismissAll(),
});

// A new user's provided check-ins, each with its measures, to start or edit. Nothing is due.
export const Provided = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "Daily check-in" });
    await expect(
      canvas.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(["Daily check-in", "Weekly check-in", "Recovery check-in"]);
    // Headings are Evergreen, the strong-text token.
    // Tracking groups share the check-ins' tab, so the way to them starts here.
    await expect(canvas.getByRole("link", { name: "Tracking groups" })).toHaveAttribute(
      "href",
      "/biometrics/tracking-groups",
    );
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveStyle({
      color: tokenTextColour("text-text-strong"),
    });
    const weeklyMeasures = canvas.getByRole("list", { name: "Measures in Weekly check-in" });
    await expect(
      within(weeklyMeasures)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Weight", "Body fat", "Waist", "Hips"]);
    await expect(canvas.getByRole("button", { name: "Move Daily check-in up" })).toBeDisabled();

    await userEvent.click(canvas.getByRole("link", { name: "Start Weekly check-in" }));
    await expect(
      await canvas.findByText(`Opened /biometrics/check-ins/${weekly?.id}`),
    ).toBeVisible();
  },
});

// Moving a check-in sends every check-in in the new order.
export const Reorder = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Move Recovery check-in up" }));

    await waitFor(() =>
      expect(sent.reorder).toEqual([{ ids: [daily?.id, recovery?.id, weekly?.id] }]),
    );
  },
});

// Deleting asks first, then sends the check-in's version.
export const Delete = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Delete Weekly check-in" }));
    const dialog = within(document.body).getByRole("alertdialog", {
      name: "Delete Weekly check-in?",
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    await within(toastRegion()).findByText("Check-in deleted");
    await expect(sent.delete).toEqual([{ id: weekly?.id, expectedVersion: 1 }]);
  },
});

// A user who deleted every check-in sees how to make one; a renamed one shows the user's name.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        "You have no check-ins. Create one to record several measures together.",
      ),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "New check-in" })).toBeVisible();
  },
});

export const Renamed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([checkInOf("After a run", ["weight", "waist"]), checkInOf("Evenings", [])]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "After a run" })).toBeVisible();
    await expect(canvas.getByText("No measures yet")).toBeVisible();
  },
});
