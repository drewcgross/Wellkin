import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { customMeasurementOf, measurementList } from "../../seed.ts";
import { EditMeasurementPage, NewMeasurementPage } from "./measurement-page.tsx";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

const API = "/api/capabilities/modules/biometrics";
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

const WATER = customMeasurementOf("Glasses of water", "count", {
  description: "Each full glass.",
  version: 3,
});

/** Where a saved measurement leads: the measurement page, stood in for by its id. */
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
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

/** What the stories' API received, reset by `api` before each story. */
const sent: { create: unknown[]; edit: unknown[] } = { create: [], edit: [] };

function api(answer?: () => Response) {
  sent.create = [];
  sent.edit = [];
  return [
    http.post(`${API}/listMeasurements`, () => ok({ items: [...measurementList().items, WATER] })),
    http.post(`${API}/createMeasurement`, async ({ request }) => {
      const body = await request.json();
      sent.create.push(body);
      return answer ? answer() : ok(WATER);
    }),
    http.post(`${API}/editMeasurement`, async ({ request }) => {
      sent.edit.push(await request.json());
      return answer ? answer() : ok({ ...WATER, version: 4 });
    }),
  ];
}

const meta = preview.meta({
  title: "Biometrics/Custom measurement",
  component: RoutedMeasurementPage,
  args: { path: "/biometrics/measurements/new" },
  beforeEach: () => () => toast.dismissAll(),
});

// A new measurement: a name, an optional description and how it is measured, which is fixed for
// good. Created, it opens the new measurement.
export const Create = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New measurement" });
    const dimension = within(form).getByRole("combobox", { name: "Measured as" });
    await expect(dimension).toHaveAccessibleDescription(/can't be changed later/);
    // A derived measurement's dimension is never offered: its values are only calculated.
    const offered = within(dimension)
      .getAllByRole("option")
      .map((option) => option.getAttribute("value"));
    await expect(offered).not.toContain("body-mass-index");
    await expect(offered).not.toContain("ratio");

    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Glasses of water");
    await userEvent.type(
      within(form).getByRole("textbox", { name: "Description (optional)" }),
      "Each full glass.",
    );
    await userEvent.selectOptions(dimension, "Count (a number of things)");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));

    await expect(await canvas.findByText(`Opened ${WATER.id}`)).toBeVisible();
    await within(toastRegion()).findByText("Measurement created");
    await expect(sent.create).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        name: "Glasses of water",
        description: "Each full glass.",
        dimension: "count",
      },
    ]);
  },
});

// A blank or overlong name is caught before sending; a rule the server reports is shown on its
// field, never as a toast.
export const FieldErrors = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(() =>
        failure("rule_violation", 422, {
          violations: [{ field: "description", rule: "too_long" }],
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New measurement" });
    const name = within(form).getByRole("textbox", { name: "Name" });
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));
    await expect(name).toHaveAccessibleDescription(/Enter a name\./);
    await expect(sent.create).toEqual([]);

    await userEvent.type(name, "a".repeat(81));
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));
    await expect(name).toHaveAccessibleDescription(/80 characters or fewer/);
    await expect(sent.create).toEqual([]);

    await userEvent.clear(name);
    await userEvent.type(name, "Steps");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));
    await waitFor(() =>
      expect(
        within(form).getByRole("textbox", { name: "Description (optional)" }),
      ).toHaveAccessibleDescription(/500 characters or fewer/),
    );
    await expect(name).not.toHaveAttribute("aria-invalid");
  },
});

// A failed create is retried with the same id, so the measurement is stored at most once.
export const RetrySameId = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(() => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New measurement" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Steps");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));
    await userEvent.click(await within(toastRegion()).findByRole("button", { name: "Retry" }));

    await waitFor(() => expect(sent.create).toHaveLength(2));
    const [first, second] = sent.create;
    await expect(second).toEqual(first);
  },
});

// At the limit of custom measurements a create says so; retrying would only fail again.
export const TooMany = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(() =>
        failure("rule_violation", 422, { violations: [{ field: "id", rule: "too_many" }] }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New measurement" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Steps");
    await userEvent.click(within(form).getByRole("button", { name: "Create measurement" }));

    const region = toastRegion();
    await expect(
      await within(region).findByText(
        "You've reached the limit of 100 custom measurements. Delete one to add another.",
      ),
    ).toBeVisible();
    await expect(within(region).queryByRole("button", { name: "Retry" })).toBeNull();
  },
});

// Editing renames and redescribes; how it is measured is shown but cannot change. Only changed
// fields are sent, against the version shown.
export const Edit = meta.story({
  args: { path: `/biometrics/measurements/${WATER.id}/edit` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit measurement" });
    const name = within(form).getByRole("textbox", { name: "Name" });
    await expect(name).toHaveValue("Glasses of water");
    await expect(within(form).queryByRole("combobox", { name: "Measured as" })).toBeNull();
    await expect(
      within(form).getByText("Measured as Count (a number of things). This can't be changed."),
    ).toBeVisible();

    await userEvent.clear(name);
    await userEvent.type(name, "Water (glasses)");
    await userEvent.click(within(form).getByRole("button", { name: "Save changes" }));

    await expect(await canvas.findByText(`Opened ${WATER.id}`)).toBeVisible();
    await within(toastRegion()).findByText("Measurement updated");
    await expect(sent.edit).toEqual([
      { id: WATER.id, expectedVersion: 3, name: "Water (glasses)" },
    ]);
  },
});

// The way back names the measurement it leads to. Cancel discards a change at once; leaving another
// way with a change asks first.
export const EditLeaving = meta.story({
  args: { path: `/biometrics/measurements/${WATER.id}/edit` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit measurement" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "!");
    await userEvent.click(canvas.getByRole("link", { name: "Glasses of water" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    await userEvent.click(within(form).getByRole("link", { name: "Cancel" }));
    await expect(await canvas.findByText(`Opened ${WATER.id}`)).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(sent.edit).toEqual([]);
  },
});

// Someone changed the measurement since it was opened: nothing is overwritten, and the toast offers
// to reload it.
export const EditConflict = meta.story({
  args: { path: `/biometrics/measurements/${WATER.id}/edit` },
  beforeEach: ({ msw }) => {
    msw.use(...api(() => failure("conflict", 409, { currentVersion: 4 })));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit measurement" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "!");
    await userEvent.click(within(form).getByRole("button", { name: "Save changes" }));

    await expect(
      await within(toastRegion()).findByRole("button", { name: "Reload" }),
    ).toBeVisible();
  },
});

// A standard measurement, or a measurement of someone else's, is not the user's to edit.
export const NotEditable = meta.story({
  args: { path: "/biometrics/measurements/weight/edit" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("This measurement couldn't be found.")).toBeVisible();
    await expect(canvas.queryByRole("form")).toBeNull();
  },
});
