import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { biometricsMessages } from "../../messages.ts";
import { checkInOf, measurementList, providedCheckIns } from "../../seed.ts";
import { CheckInsSection } from "./check-ins-section.tsx";

const API = "/api/capabilities/modules/biometrics";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function RoutedCheckInsSection() {
  const router = createMemoryRouter(
    [
      { path: "/biometrics/check-ins", Component: CheckInsSection },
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
    http.post(`${API}/listMeasurements`, () => ok(measurementList())),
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

const menuItems = (menu: HTMLElement) =>
  within(menu)
    .getAllByRole("menuitem")
    .map((item) => item.textContent);

/** Chooses `action` from the ⋯ menu of the check-in `name`. The menu is outside the canvas. */
async function chooseAction(canvas: ReturnType<typeof within>, name: string, action: string) {
  await userEvent.click(await canvas.findByRole("button", { name: `Actions for ${name}` }));
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
}

const meta = preview.meta({
  title: "Biometrics/Check-ins & tracking groups/Check-ins",
  component: RoutedCheckInsSection,
  beforeEach: () => () => toast.dismissAll(),
});

// A new user's provided check-ins, each described by its default, to start or edit. Nothing is due.
export const Provided = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "Daily check-in" });
    await expect(
      canvas.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["Daily check-in", "Weekly check-in", "Recovery check-in"]);
    // Headings are Evergreen, the strong-text token.
    await expect(canvas.getByRole("heading", { level: 2, name: "Check-ins" })).toHaveStyle({
      color: tokenTextColour("text-text-strong"),
    });
    for (const description of [
      "Everyday measurements",
      "Longer-term tracking",
      "How your body is recovering",
    ]) {
      await expect(canvas.getByText(description)).toBeVisible();
    }
    // A description sits above the check-in's measurements, never in place of them.
    await expect(
      canvas.getByRole("list", { name: "Measurements in Weekly check-in" }),
    ).toBeVisible();
    // Each check-in's actions sit in its ⋯ menu; the first can't move up, the last can't move down.
    await userEvent.click(canvas.getByRole("button", { name: "Actions for Daily check-in" }));
    await expect(menuItems(await screen.findByRole("menu"))).toEqual([
      "Edit",
      "Move down",
      "Delete",
    ]);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(canvas.getByRole("button", { name: "Actions for Recovery check-in" }));
    await expect(menuItems(await screen.findByRole("menu"))).toEqual(["Edit", "Move up", "Delete"]);
    await userEvent.keyboard("{Escape}");

    // Start opens the recording sheet for the check-in over this page. Its label stays fixed;
    // the check-in's name describes it.
    const starts = canvas.getAllByRole("link", { name: "Start check-in" });
    await expect(starts.map((start) => start.getAttribute("href"))).toEqual(
      [daily, weekly, recovery].map(
        (checkIn) => `/biometrics/check-ins?checkIn=${checkIn?.id ?? ""}`,
      ),
    );
    await expect(starts[1]).toHaveAccessibleDescription("Weekly check-in");
  },
});

// Moving a check-in sends every check-in in the new order.
export const Reorder = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await chooseAction(canvas, "Recovery check-in", "Move up");

    await waitFor(() =>
      expect(sent.reorder).toEqual([{ ids: [daily?.id, recovery?.id, weekly?.id] }]),
    );
  },
});

// Editing opens the check-in's editor.
export const Edit = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await chooseAction(canvas, "Weekly check-in", "Edit");
    await expect(
      await canvas.findByText(`Opened /biometrics/check-ins/${weekly?.id}/edit`),
    ).toBeVisible();
  },
});

// Deleting asks first, then sends the check-in's version. Cancelling returns to the ⋯ button.
export const Delete = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await chooseAction(canvas, "Weekly check-in", "Delete");
    const cancelled = await within(document.body).findByRole("alertdialog", {
      name: "Delete Weekly check-in?",
    });
    await userEvent.click(within(cancelled).getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Actions for Weekly check-in" })).toHaveFocus(),
    );
    await expect(sent.delete).toEqual([]);

    await chooseAction(canvas, "Weekly check-in", "Delete");
    const dialog = await within(document.body).findByRole("alertdialog", {
      name: "Delete Weekly check-in?",
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    await within(toastRegion()).findByText("Check-in deleted");
    await expect(sent.delete).toEqual([{ id: weekly?.id, expectedVersion: 1 }]);
  },
});

// A user who deleted every check-in sees how to make one.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        "You have no check-ins. Create one to record several measurements together.",
      ),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "New check-in" })).toBeVisible();
  },
});

// The user's own check-ins: one described in the user's words above its measurements, one listing
// its measurements without a description, and one with neither.
export const Renamed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api([
        checkInOf("Before bed", ["weight"], "Winding down"),
        checkInOf("After a run", ["weight", "waist"]),
        checkInOf("Evenings", []),
      ]),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "After a run" })).toBeVisible();
    await expect(canvas.getByText("Winding down")).toBeVisible();
    const beforeBed = canvas.getByRole("list", { name: "Measurements in Before bed" });
    await expect(
      within(beforeBed)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Weight"]);
    const afterARun = canvas.getByRole("list", { name: "Measurements in After a run" });
    await expect(
      within(afterARun)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Weight", "Waist"]);
    await expect(canvas.getByText("No measurements yet")).toBeVisible();
  },
});
