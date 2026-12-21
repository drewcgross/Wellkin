import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, trackingGroupOf } from "../../seed.ts";
import { TrackingGroupPage } from "./tracking-group-page.tsx";
import { TrackingGroupsSection } from "./tracking-groups-section.tsx";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

const API = "/api/capabilities/modules/biometrics";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

type Group = ReturnType<typeof trackingGroupOf>;

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/biometrics/tracking-groups", Component: TrackingGroupsSection },
      { path: "/biometrics/tracking-groups/new", Component: TrackingGroupPage },
      { path: "/biometrics/tracking-groups/:group/edit", Component: TrackingGroupPage },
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
const createBody = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  members: z.array(z.string()),
});
const editBody = z.object({
  id: z.string(),
  name: z.string().optional(),
  description: z.string().optional(),
  members: z.array(z.string()).optional(),
});
const idsBody = z.object({ ids: z.array(z.string()) });
const deleteBody = z.object({ id: z.string() });

/** A stateful fake of the tracking-group capabilities over `initial`. */
function api(initial: Group[]): HttpHandler[] {
  let groups = [...initial];
  const bump = (group: Group): Group => ({ ...group, version: group.version + 1 });
  return [
    http.post(`${API}/listMeasurements`, () => ok(measurementList())),
    http.post(`${API}/listTrackingGroups`, () => ok({ items: groups })),
    http.post(`${API}/createTrackingGroup`, async ({ request }) => {
      const { id, name, description, members } = createBody.parse(await request.json());
      const created = trackingGroupOf(name.trim(), members, {
        id,
        description: description.trim() || null,
      });
      groups = [...groups, created];
      return ok(created);
    }),
    http.post(`${API}/editTrackingGroup`, async ({ request }) => {
      const { id, name, description, members } = editBody.parse(await request.json());
      groups = groups.map((group) =>
        group.id === id
          ? bump({
              ...group,
              name: name ?? group.name,
              description:
                description === undefined ? group.description : description.trim() || null,
              members: members ?? group.members,
            })
          : group,
      );
      return ok(groups.find((group) => group.id === id));
    }),
    http.post(`${API}/reorderTrackingGroups`, async ({ request }) => {
      const { ids } = idsBody.parse(await request.json());
      groups = ids.flatMap((id) => groups.filter((group) => group.id === id));
      return ok({ items: groups });
    }),
    http.post(`${API}/deleteTrackingGroup`, async ({ request }) => {
      const { id } = deleteBody.parse(await request.json());
      groups = groups.filter((group) => group.id !== id);
      return ok({ id, version: 2 });
    }),
  ];
}

const MORNING = trackingGroupOf("Morning", ["resting-heart-rate", "weight"]);
const SHAPE = trackingGroupOf("Shape", ["waist", "hips"]);

/** Chooses `action` from the ⋯ menu of the group `name`. The menu is outside the canvas. */
async function chooseAction(canvas: ReturnType<typeof within>, name: string, action: string) {
  await userEvent.click(await canvas.findByRole("button", { name: `Actions for ${name}` }));
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
}

const meta = preview.meta({
  title: "Biometrics/Check-ins & tracking groups/Tracking groups",
  component: RoutedPage,
  beforeEach: () => () => toast.dismissAll(),
});

const groupNames = (canvas: ReturnType<typeof within>) =>
  canvas.getAllByRole("heading", { level: 3 }).map((heading: HTMLElement) => heading.textContent);

// Groups in the user's order with their members; moving one reorders, deleting asks first.
export const List = meta.story({
  args: { path: "/biometrics/tracking-groups" },
  beforeEach: ({ msw }) => {
    msw.use(...api([MORNING, SHAPE]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 3, name: "Morning" })).toBeVisible();
    const members = canvas.getByRole("list", { name: "Measurements in Morning" });
    await expect(
      within(members)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Resting heart rate", "Weight"]);
    // Each group's actions sit in its ⋯ menu; the first can't move up.
    await userEvent.click(canvas.getByRole("button", { name: "Actions for Morning" }));
    await expect(
      within(await screen.findByRole("menu"))
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Edit", "Move down", "Delete"]);
    await userEvent.keyboard("{Escape}");

    await chooseAction(canvas, "Shape", "Move up");
    await waitFor(() => expect(groupNames(canvas)).toEqual(["Shape", "Morning"]));

    await chooseAction(canvas, "Shape", "Delete");
    const dialog = await within(document.body).findByRole("alertdialog", { name: "Delete Shape?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(groupNames(canvas)).toEqual(["Morning"]));
  },
});

export const Empty = meta.story({
  args: { path: "/biometrics/tracking-groups" },
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("You have no tracking groups yet.")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "New tracking group" })).toBeVisible();
  },
});

// A new group needs a name; its members can be added and ordered before saving.
export const Create = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New tracking group" });
    await userEvent.click(within(form).getByRole("button", { name: "Save tracking group" }));
    await expect(within(form).getByText("Enter a name.")).toBeVisible();

    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Heart");
    const picker = within(form).getByRole("combobox", { name: "Add a measurement" });
    await userEvent.selectOptions(picker, "Weight");
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    await userEvent.selectOptions(picker, "Resting heart rate");
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    await userEvent.click(within(form).getByRole("button", { name: "Move Resting heart rate up" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save tracking group" }));

    await expect(await canvas.findByRole("heading", { level: 3, name: "Heart" })).toBeVisible();
    const members = canvas.getByRole("list", { name: "Measurements in Heart" });
    await expect(
      within(members)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Resting heart rate", "Weight"]);
  },
});

// Edit in a group's ⋯ menu starts from its name and members; removing one saves the rest.
export const Edit = meta.story({
  args: { path: "/biometrics/tracking-groups" },
  beforeEach: ({ msw }) => {
    msw.use(...api([MORNING, SHAPE]));
  },
  play: async ({ canvas }) => {
    await chooseAction(canvas, "Shape", "Edit");
    const form = await canvas.findByRole("form", { name: "Edit tracking group" });
    await expect(within(form).getByRole("textbox", { name: "Name" })).toHaveValue("Shape");
    await userEvent.click(within(form).getByRole("button", { name: "Remove Waist" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save tracking group" }));

    const members = await canvas.findByRole("list", { name: "Measurements in Shape" });
    await expect(
      within(members)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Hips"]);
  },
});

// Removing a member is a change: leaving by the way back asks first. Cancel discards it at once.
export const EditLeaving = meta.story({
  args: { path: "/biometrics/tracking-groups" },
  beforeEach: ({ msw }) => {
    msw.use(...api([MORNING, SHAPE]));
  },
  play: async ({ canvas }) => {
    await chooseAction(canvas, "Shape", "Edit");
    const form = await canvas.findByRole("form", { name: "Edit tracking group" });
    await userEvent.click(within(form).getByRole("button", { name: "Remove Waist" }));
    await userEvent.click(canvas.getByRole("link", { name: "Groups" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    await userEvent.click(within(form).getByRole("link", { name: "Cancel" }));
    const members = await canvas.findByRole("list", { name: "Measurements in Shape" });
    await expect(screen.queryByRole("alertdialog")).toBeNull();
    await expect(
      within(members)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Waist", "Hips"]);
  },
});

// A description, up to its limit, shows above the group's measurements; clearing it leaves them.
export const Describe = meta.story({
  args: { path: "/biometrics/tracking-groups" },
  beforeEach: ({ msw }) => {
    msw.use(...api([SHAPE]));
  },
  play: async ({ canvas }) => {
    await chooseAction(canvas, "Shape", "Edit");
    let form = await canvas.findByRole("form", { name: "Edit tracking group" });
    const description = within(form).getByRole("textbox", { name: "Description (optional)" });
    await expect(description).toHaveAttribute("maxlength", "120");
    await expect(description).toHaveAccessibleDescription(
      "A few words on what it's for, up to 120 characters.",
    );
    await userEvent.type(description, "How my shape changes");
    await userEvent.click(within(form).getByRole("button", { name: "Save tracking group" }));

    await expect(await canvas.findByText("How my shape changes")).toBeVisible();
    await expect(canvas.getByRole("list", { name: "Measurements in Shape" })).toBeVisible();

    await chooseAction(canvas, "Shape", "Edit");
    form = await canvas.findByRole("form", { name: "Edit tracking group" });
    await userEvent.clear(within(form).getByRole("textbox", { name: "Description (optional)" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save tracking group" }));
    await expect(await canvas.findByRole("list", { name: "Measurements in Shape" })).toBeVisible();
    await waitFor(() => expect(canvas.queryByText("How my shape changes")).toBeNull());
  },
});

// On a phone the editor fits the screen: nothing sits past its right edge, however long the members'
// names, and each member's move and remove buttons stay 44px touch targets.
export const PhoneEditor = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api([]));
  },
  play: async ({ canvas }) => {
    await expect(window.innerWidth).toBeLessThanOrEqual(390);
    const form = await canvas.findByRole("form", { name: "New tracking group" });
    const picker = within(form).getByRole("combobox", { name: "Add a measurement" });
    const longNamed = within(picker)
      .getAllByRole("option")
      .map((option) => option.textContent)
      .toSorted((a, b) => b.length - a.length)
      .slice(0, 3);
    for (const name of longNamed) {
      await userEvent.selectOptions(picker, name);
      await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    }

    const screenWidth = document.documentElement.clientWidth;
    await expect(document.documentElement.scrollWidth).toBe(screenWidth);
    const controls = [
      within(form).getByRole("textbox", { name: "Name" }),
      within(form).getByRole("textbox", { name: "Description (optional)" }),
      picker,
    ];
    for (const name of longNamed) {
      const memberButtons = [`Move ${name} up`, `Move ${name} down`, `Remove ${name}`].map(
        (label) => within(form).getByRole("button", { name: label }),
      );
      for (const button of memberButtons) {
        const { width, height } = button.getBoundingClientRect();
        await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
      }
      controls.push(...memberButtons);
    }
    for (const control of controls) {
      await expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(screenWidth);
    }
  },
});

// At the limit of tracking groups a create says so; retrying would only fail again.
export const TooMany = meta.story({
  args: { path: "/biometrics/tracking-groups/new" },
  beforeEach: ({ msw }) => {
    // Handlers listed first answer first: this create fails, the rest are the fake's.
    msw.use(
      http.post(`${API}/createTrackingGroup`, () =>
        HttpResponse.json(
          {
            ok: false,
            error: {
              code: "rule_violation",
              message: "Too many tracking groups",
              details: { violations: [{ field: "id", rule: "too_many" }] },
            },
          },
          { status: 422 },
        ),
      ),
      ...api([]),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New tracking group" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Name" }), "Heart");
    await userEvent.click(within(form).getByRole("button", { name: "Save tracking group" }));

    const region = within(document.body).getByRole("region", { name: /Notifications/ });
    await expect(
      await within(region).findByText(
        "You've reached the limit of 50 tracking groups. Delete one to add another.",
      ),
    ).toBeVisible();
    await expect(within(region).queryByRole("button", { name: "Retry" })).toBeNull();
  },
});
