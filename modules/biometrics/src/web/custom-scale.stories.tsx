import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { customScaleOf, measurementList } from "../../seed.ts";
import { EditMeasurementPage, NewMeasurementPage } from "./measurement-page.tsx";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

// Custom scale measurements (spec #51 "Custom measurements"): made with bounds and end labels the user
// chooses; changing the bounds starts a new definition, after a warning when a goal uses it.

const API = "/api/capabilities/modules";
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

const SHOULDER = customScaleOf(
  "Shoulder discomfort",
  { min: 0, max: 5, lowLabel: "None", highLabel: "Worst" },
  { version: 2 },
);

function MeasurementDetail() {
  return <p>{`Opened ${useParams().measurement ?? ""}`}</p>;
}

function RoutedMeasurementPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/biometrics/measurements/new", Component: NewMeasurementPage },
      { path: "/biometrics/measurements/:measurement/edit", Component: EditMeasurementPage },
      { path: "/biometrics/measurements/:measurement?", Component: MeasurementDetail },
    ]),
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

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

/** What the stories' API received, reset by `api` before each story. */
const sent: { create: unknown[]; change: unknown[] } = { create: [], change: [] };

/** An active, available goal of the user's on the shoulder measurement. */
const goal = (index: number) => ({
  id: `019ca8bb-b5c0-7000-8000-00000000a${String(index).padStart(3, "0")}`,
  metricId: `modules.biometrics.${SHOULDER.id}`,
  progress: { available: true },
});

/** The API, with `goals` of the user's active goals on the shoulder measurement, available. */
function api(goals = 0) {
  sent.create = [];
  sent.change = [];
  return [
    http.post(`${API}/biometrics/listMeasurements`, () =>
      ok({ items: [...measurementList().items, SHOULDER] }),
    ),
    http.post(`${API}/biometrics/createMeasurement`, async ({ request }) => {
      sent.create.push(await request.json());
      return ok(SHOULDER);
    }),
    http.post(`${API}/biometrics/changeMeasurementDefinition`, async ({ request }) => {
      sent.change.push(await request.json());
      return ok({ ...SHOULDER, version: 3 });
    }),
    http.post(`${API}/goals/listGoals`, () =>
      ok({ items: Array.from({ length: goals }, (_, index) => goal(index)), nextCursor: null }),
    ),
  ];
}

const meta = preview.meta({
  title: "Biometrics/Custom scale",
  component: RoutedMeasurementPage,
  args: { path: "/biometrics/measurements/new" },
  beforeEach: () => () => toast.dismissAll(),
});

// A scale of the user's choosing: whole-number bounds and, optionally, what each end means.
export const Create = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New measurement" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Shoulder");
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Measured as" }),
      "Scale (a whole-number rating)",
    );
    const scale = within(form).getByRole("group", { name: "Scale" });
    const max = within(scale).getByRole("textbox", { name: "Highest value" });
    await userEvent.clear(max);
    await userEvent.type(max, "5");
    await userEvent.type(within(scale).getByRole("textbox", { name: /Lowest means/ }), "None");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));

    await expect(await canvas.findByText(`Opened ${SHOULDER.id}`)).toBeVisible();
    await expect(sent.create).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        name: "Shoulder",
        description: "",
        scale: { min: 0, max: 5, lowLabel: "None", highLabel: null },
      },
    ]);
  },
});

// Bounds that are not whole numbers, or whose highest is not above the lowest, are caught before
// sending.
export const BoundsErrors = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New measurement" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Shoulder");
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Measured as" }),
      "Scale (a whole-number rating)",
    );
    const min = within(form).getByRole("textbox", { name: "Lowest value" });
    const max = within(form).getByRole("textbox", { name: "Highest value" });
    await userEvent.clear(min);
    await userEvent.type(min, "2.5");
    await userEvent.clear(max);
    await userEvent.type(max, "-1");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));

    await expect(min).toHaveAccessibleDescription("Enter a whole number.");
    await userEvent.clear(min);
    await userEvent.type(min, "3");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));
    await expect(max).toHaveAccessibleDescription("Make the highest value more than the lowest.");
    await expect(sent.create).toEqual([]);
  },
});

// New end labels reword the scale: nothing to warn of, even with a goal on it.
export const Relabel = meta.story({
  args: { path: `/biometrics/measurements/${SHOULDER.id}/edit` },
  beforeEach: ({ msw }) => {
    msw.use(...api(1));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit measurement" });
    await expect(
      within(form).getByText(/Rated on a scale\. It can't become a quantity/),
    ).toBeVisible();
    const high = within(form).getByRole("textbox", { name: /Highest means/ });
    await userEvent.clear(high);
    await userEvent.type(high, "Can't lift my arm");
    await userEvent.click(within(form).getByRole("button", { name: "Save changes" }));

    await within(toastRegion()).findByText("Measurement updated");
    await expect(sent.change).toEqual([
      {
        id: SHOULDER.id,
        expectedVersion: 2,
        scale: { min: 0, max: 5, lowLabel: "None", highLabel: "Can't lift my arm" },
      },
    ]);
  },
});

// A goal uses the measurement: changing its range says the goal will become unavailable, and asks
// before saving.
export const GoalWarning = meta.story({
  args: { path: `/biometrics/measurements/${SHOULDER.id}/edit` },
  beforeEach: ({ msw }) => {
    msw.use(...api(1));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit measurement" });
    const max = within(form).getByRole("textbox", { name: "Highest value" });
    await expect(
      within(form).getByText(/Changing the range starts a new definition/),
    ).toBeVisible();
    await userEvent.clear(max);
    await userEvent.type(max, "10");

    await expect(await within(form).findByText(/A goal uses this measurement\./)).toBeVisible();
    await userEvent.click(within(form).getByRole("button", { name: "Save changes" }));
    const dialog = await within(document.body).findByRole("alertdialog", {
      name: "Change the range?",
    });
    await expect(dialog).toHaveAccessibleDescription(/it becomes unavailable/);
    await expect(sent.change).toEqual([]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Change range" }));

    await within(toastRegion()).findByText("Measurement updated");
    await waitFor(() =>
      expect(sent.change).toEqual([
        {
          id: SHOULDER.id,
          expectedVersion: 2,
          scale: { min: 0, max: 10, lowLabel: "None", highLabel: "Worst" },
        },
      ]),
    );
  },
});
