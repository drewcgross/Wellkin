import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast, useStartTaskHere } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, Link, RouterProvider, useLocation } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, providedCheckIns } from "../../seed.ts";
import { EditCheckInPage, NewCheckInPage, OpenCheckIn } from "./check-in-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

const API = "/api/capabilities";
const BIOMETRICS = `${API}/modules/biometrics`;
const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a saved form or a link leads, stood in for by its URL. */
function Elsewhere() {
  const { pathname, search } = useLocation();
  return <p>{`Opened ${pathname}${search}`}</p>;
}

/** Overview, stood in for: it starts a new check-in. */
function OverviewStandIn() {
  const startHere = useStartTaskHere({ key: "modules.biometrics.tabs.overview" });
  return (
    <>
      <p>Overview page</p>
      <Link to="/biometrics/check-ins/new" state={startHere}>
        Start a new check-in
      </Link>
    </>
  );
}

function Routed({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/biometrics", Component: OverviewStandIn },
      { path: "/biometrics/check-ins/new", Component: NewCheckInPage },
      { path: "/biometrics/check-ins/:checkIn", Component: OpenCheckIn },
      { path: "/biometrics/check-ins/:checkIn/edit", Component: EditCheckInPage },
      { path: "*", Component: Elsewhere },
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

const provided = providedCheckIns();
const [, weekly] = provided;

/** What the stories' API received, reset by `api` before each story. */
const sent: Record<"create" | "edit", unknown[]> = { create: [], edit: [] };

function api() {
  sent.create = [];
  sent.edit = [];
  const recordAs =
    (key: keyof typeof sent, value: unknown) =>
    async ({ request }: { request: Request }) => {
      sent[key].push(await request.json());
      return ok(value);
    };
  return [
    http.post(`${BIOMETRICS}/listMeasurements`, () => ok(measurementList())),
    http.post(`${BIOMETRICS}/listCheckIns`, () => ok({ items: provided })),
    http.post(`${API}/core/prefs/get`, () => ok(metric)),
    http.post(`${BIOMETRICS}/createCheckIn`, recordAs("create", weekly)),
    http.post(`${BIOMETRICS}/editCheckIn`, recordAs("edit", weekly)),
  ];
}

const meta = preview.meta({
  title: "Biometrics/Check-in",
  component: Routed,
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

// A link to a check-in, as the perform page had, opens the recording sheet for it over the
// check-ins.
export const CheckInLink = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}` },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(`Opened /biometrics/check-ins?checkIn=${weekly?.id}`),
    ).toBeVisible();
  },
});

// Editing a provided check-in: reorder and remove its measurements. Its translated name and default
// description are not sent unless the user changes them.
export const Edit = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}/edit` },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit check-in" });
    await expect(within(form).getByRole("textbox", { name: "Name" })).toHaveValue(
      "Weekly check-in",
    );
    await expect(within(form).getByRole("textbox", { name: "Description (optional)" })).toHaveValue(
      "Longer-term tracking",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Move Waist up" }));
    await userEvent.click(within(form).getByRole("button", { name: "Remove Weight" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save check-in" }));

    await expect(await canvas.findByText("Opened /biometrics/check-ins")).toBeVisible();
    await expect(sent.edit).toEqual([
      { id: weekly?.id, expectedVersion: 1, members: ["waist", "body-fat", "hips"] },
    ]);
  },
});

// Clearing a provided check-in's default description sends an empty one: it then has none.
export const ClearDescription = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}/edit` },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit check-in" });
    await userEvent.clear(within(form).getByRole("textbox", { name: "Description (optional)" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save check-in" }));

    await expect(await canvas.findByText("Opened /biometrics/check-ins")).toBeVisible();
    await expect(sent.edit).toEqual([{ id: weekly?.id, expectedVersion: 1, description: "" }]);
  },
});

// A new check-in needs a name; its description is optional; its measurements are added in order.
export const New = meta.story({
  args: { path: "/biometrics/check-ins/new" },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New check-in" });
    await userEvent.click(within(form).getByRole("button", { name: "Save check-in" }));
    await expect(within(form).getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription(
      "Enter a name.",
    );
    await expect(sent.create).toEqual([]);

    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "After a run");
    await userEvent.type(
      within(form).getByRole("textbox", { name: "Description (optional)" }),
      "Cooling down",
    );
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Add a measurement" }),
      "Waist",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save check-in" }));

    await within(toastRegion()).findByText("Check-in saved");
    await expect(sent.create).toEqual([
      {
        id: expect.any(String),
        name: "After a run",
        description: "Cooling down",
        members: ["waist"],
      },
    ]);
  },
});

// At the limit of check-ins a create says so; retrying would only fail again.
export const TooMany = meta.story({
  args: { path: "/biometrics/check-ins/new" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${BIOMETRICS}/createCheckIn`, () =>
        HttpResponse.json(
          {
            ok: false,
            error: {
              code: "rule_violation",
              message: "Too many check-ins",
              details: { violations: [{ field: "id", rule: "too_many" }] },
            },
          },
          { status: 422 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New check-in" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "After a run");
    await userEvent.click(within(form).getByRole("button", { name: "Save check-in" }));

    const region = toastRegion();
    await expect(
      await within(region).findByText(
        "You've reached the limit of 50 check-ins. Delete one to add another.",
      ),
    ).toBeVisible();
    await expect(within(region).queryByRole("button", { name: "Retry" })).toBeNull();
  },
});

// Cancel is an explicit discard: back to the check-ins at once, nothing sent, even with a change.
export const Cancel = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}/edit` },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit check-in" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), " plus");
    await userEvent.click(within(form).getByRole("link", { name: "Cancel" }));
    await expect(await canvas.findByText("Opened /biometrics/check-ins")).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(sent.edit).toEqual([]);
  },
});

// Leaving another way with a change asks first; Keep editing keeps it. Unchanged, it leaves quietly.
export const LeavingAsks = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}/edit` },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit check-in" });
    const back = canvas.getByRole("link", { name: "Groups" });
    const name = within(form).getByRole("textbox", { name: "Name" });
    await userEvent.type(name, " plus");
    await userEvent.click(back);
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await expect(warning).toHaveAccessibleDescription(
      "Your changes to Edit check-in aren't saved. Discarding them keeps what was saved before.",
    );
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(name).toHaveValue("Weekly check-in plus");

    // Typed back to how it was: nothing to lose, so no question.
    await userEvent.type(name, "{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}");
    await userEvent.click(back);
    await expect(await canvas.findByText("Opened /biometrics/check-ins")).toBeVisible();
    await expect(screen.queryByRole("alertdialog")).toBeNull();
  },
});

// Started from Overview, the way back and Cancel return there, not to Groups, where check-ins are
// kept; once saved, the new check-in shows on Groups among the others.
export const StartedFromOverview = meta.story({
  args: { path: "/biometrics" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Start a new check-in" }));
    const form = await canvas.findByRole("form", { name: "New check-in" });
    await expect(canvas.getByRole("link", { name: "Overview" })).toBeVisible();
    await userEvent.click(within(form).getByRole("link", { name: "Cancel" }));
    await expect(await canvas.findByText("Overview page")).toBeVisible();

    await userEvent.click(canvas.getByRole("link", { name: "Start a new check-in" }));
    const again = await canvas.findByRole("form", { name: "New check-in" });
    await userEvent.type(within(again).getByRole("textbox", { name: "Name" }), "Evening");
    await userEvent.click(within(again).getByRole("button", { name: "Save check-in" }));
    await expect(await canvas.findByText("Opened /biometrics/check-ins")).toBeVisible();
  },
});
