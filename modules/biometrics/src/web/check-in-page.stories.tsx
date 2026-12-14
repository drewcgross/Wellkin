import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, providedCheckIns, readingOf, recordingOf } from "../../seed.ts";
import { CheckInPage, EditCheckInPage, NewCheckInPage } from "./check-in-page.tsx";

const API = "/api/capabilities";
const BIOMETRICS = `${API}/modules/biometrics`;
const metric = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 1 } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a saved form leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function Routed({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      { path: "/biometrics/check-ins/new", Component: NewCheckInPage },
      { path: "/biometrics/check-ins/:checkIn", Component: CheckInPage },
      { path: "/biometrics/check-ins/:checkIn/edit", Component: EditCheckInPage },
      { path: "*", Component: Elsewhere },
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

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const provided = providedCheckIns();
const [, weekly] = provided;
const saved = readingOf("weight", 81.6, "2026-03-01T09:30:00.000Z");

/** What the stories' API received, reset by `api` before each story. */
const sent: Record<"record" | "create" | "edit", unknown[]> = { record: [], create: [], edit: [] };

function api() {
  sent.record = [];
  sent.create = [];
  sent.edit = [];
  const recordAs =
    (key: keyof typeof sent, value: unknown) =>
    async ({ request }: { request: Request }) => {
      sent[key].push(await request.json());
      return ok(value);
    };
  return [
    http.post(`${BIOMETRICS}/listMeasures`, () => ok(measureList())),
    http.post(`${BIOMETRICS}/listCheckIns`, () => ok({ items: provided })),
    http.post(`${API}/core/prefs/get`, () => ok(metric)),
    http.post(`${BIOMETRICS}/recordReadings`, recordAs("record", recordingOf([saved]))),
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

// Performing a check-in: the recording form, titled with it and pre-filled with its measures in
// order. A partly filled one records only what was filled in, as one recording with the note.
export const CheckInForm = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}` },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Weekly check-in" });
    for (const measure of ["Weight", "Body fat", "Waist"]) {
      await expect(within(form).getByRole("textbox", { name: measure })).toHaveValue("");
    }
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "81.6");
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "Tired");
    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    await within(toastRegion()).findByText("Recording saved");
    await expect(sent.record).toEqual([
      {
        id: expect.any(String),
        takenAt: expect.any(String),
        note: "Tired",
        readings: [
          { id: expect.any(String), measure: "weight", value: { value: 81.6, unit: "kg" } },
        ],
      },
    ]);
  },
});

// A check-in that no longer exists says so and leads back to the check-ins.
export const Missing = meta.story({
  args: { path: "/biometrics/check-ins/019ca8bb-b5c0-7000-8000-ffffffffffff" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("This check-in no longer exists.")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "All check-ins" })).toBeVisible();
  },
});

// Editing a provided check-in: reorder and remove its measures. Its translated name is not sent
// unless the user changes it.
export const Edit = meta.story({
  args: { path: `/biometrics/check-ins/${weekly?.id}/edit` },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Edit check-in" });
    await expect(within(form).getByRole("textbox", { name: "Name" })).toHaveValue(
      "Weekly check-in",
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

// A new check-in needs a name; its measures are added in order.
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
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Add a measure" }),
      "Waist",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save check-in" }));

    await within(toastRegion()).findByText("Check-in saved");
    await expect(sent.create).toEqual([
      { id: expect.any(String), name: "After a run", members: ["waist"] },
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
