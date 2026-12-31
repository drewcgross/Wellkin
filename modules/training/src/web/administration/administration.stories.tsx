import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../../.storybook/preview.tsx";
import { trainingMessages } from "../../../messages.ts";
import { AdministrationIndex, AdministrationLayout } from "./administration-layout.tsx";
import {
  ActivityCategoriesTab,
  BuiltInTab,
  EquipmentTab,
  FamiliesTab,
} from "./administration-tabs.tsx";

const API = "/api/capabilities/modules/training";
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

function RoutedCatalogue({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/training/administration",
        Component: AdministrationLayout,
        children: [
          { path: "/training/administration", Component: AdministrationIndex },
          { path: "/training/administration/equipment", Component: EquipmentTab },
          {
            path: "/training/administration/activity-categories",
            Component: ActivityCategoriesTab,
          },
          { path: "/training/administration/families", Component: FamiliesTab },
          { path: "/training/administration/built-in", Component: BuiltInTab },
        ],
      },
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

interface Item {
  id: string;
  name: string;
  catalogueKey: string | null;
  retired: boolean;
  version: number;
}

const item = (id: number, name: string, overrides: Partial<Item> = {}): Item => ({
  id: `01963d40-0000-7000-8000-${String(id).padStart(12, "0")}`,
  name,
  catalogueKey: null,
  retired: false,
  version: 1,
  ...overrides,
});

// A baseline item with its catalogue key, an administrator's own, and a retired one.
const VOCABULARIES = {
  activityCategories: [
    item(1, "Strength", { catalogueKey: "strength" }),
    item(2, "Cardio", { catalogueKey: "cardio" }),
    item(3, "Dance", { retired: true, version: 2 }),
  ],
  equipment: [
    item(10, "Barbell", { catalogueKey: "barbell" }),
    item(11, "Pull-up bar"),
    item(12, "Suspension trainer", { retired: true, version: 2 }),
  ],
  families: [],
};

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const nameTaken = () =>
  failure("rule_violation", 422, { violations: [{ field: "name", rule: "name_taken" }] });

const sent: { capability: string; body: unknown }[] = [];
const change = z.looseObject({ id: z.string(), name: z.string().optional() });

/** The Training catalogue's API, faked over a copy of `VOCABULARIES` its changes update. */
const api = () => {
  const vocabularies = structuredClone(VOCABULARIES);
  sent.length = 0;
  const all = () => [
    ...vocabularies.activityCategories,
    ...vocabularies.equipment,
    ...vocabularies.families,
  ];
  const changed = (
    capability: string,
    apply: (found: Item, body: { name?: string | undefined }) => void,
  ) =>
    http.post(`${API}/${capability}`, async ({ request }) => {
      const body = change.parse(await request.json());
      sent.push({ capability, body });
      const found = all().find(({ id }) => id === body.id);
      if (!found) return failure("not_found", 404);
      apply(found, body);
      found.version += 1;
      return ok(found);
    });
  return [
    http.post(`${API}/listVocabularies`, () => ok(vocabularies)),
    http.post(`${API}/createVocabularyItem`, async ({ request }) => {
      const body = z.looseObject({ id: z.string(), name: z.string() }).parse(await request.json());
      sent.push({ capability: "createVocabularyItem", body });
      const added = {
        id: body.id,
        name: body.name,
        catalogueKey: null,
        retired: false,
        version: 1,
      };
      vocabularies.equipment.push(added);
      return ok(added);
    }),
    changed("renameVocabularyItem", (found, { name }) => {
      found.name = name ?? found.name;
    }),
    changed("retireVocabularyItem", (found) => {
      found.retired = true;
    }),
    changed("restoreVocabularyItem", (found) => {
      found.retired = false;
    }),
  ];
};

const meta = preview.meta({
  title: "Training/Administration",
  component: RoutedCatalogue,
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
});

const listOf = async (canvas: ReturnType<typeof within>, name: string) =>
  within(await canvas.findByRole("list", { name }));

const actionsFor = async (name: string) => {
  await userEvent.click(screen.getByRole("button", { name: `Actions for ${name}` }));
  return within(await screen.findByRole("menu"));
};

// Equipment: under the catalogue's own name and tabs, each item by its name alone, retired ones
// marked. What retiring does is said when retiring, not on the page.
export const Equipment = meta.story({
  args: { path: "/training/administration/equipment" },
  play: async ({ canvas }) => {
    const list = await listOf(canvas, "Equipment");
    await expect(
      canvas.getByRole("heading", { level: 1, name: "Training catalogue" }),
    ).toBeVisible();
    await expect(
      within(canvas.getByRole("navigation", { name: "Training catalogue" }))
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual([
      "Exercises",
      "Routines",
      "Routine groups",
      "Equipment",
      "Activity categories",
      "Exercise families",
      "Built-in definitions",
    ]);
    await expect(canvas.getByRole("link", { name: "Equipment" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const rows = list.getAllByRole("listitem");
    await expect(rows.map((row) => row.textContent)).toEqual([
      "Barbell",
      "Pull-up bar",
      "Suspension trainerRetired",
    ]);
    await expect(canvas.queryByText(/isn't offered for new ones/)).toBeNull();
  },
});

const rectOf = (element: Element) => element.getBoundingClientRect();

/** Where a tab's Add sits against its heading and the collection under it. */
const addPlacement = async (
  canvas: ReturnType<typeof within>,
  { list, add, description }: { list: string; add: string; description: RegExp },
) => {
  const items = rectOf(await canvas.findByRole("list", { name: list }));
  const heading = rectOf(canvas.getByRole("heading", { level: 2 }));
  const action = rectOf(canvas.getByRole("button", { name: add }));
  const about = rectOf(canvas.getByText(description));
  return {
    besideHeading: Math.abs(action.top - heading.top) < 1,
    atRight: Math.abs(action.right - items.right) < 1,
    gap: Math.round(items.top - Math.max(action.bottom, about.bottom)),
  };
};

/** The section spacing between a page's header and its collection. */
const HEADER = { besideHeading: true, atRight: true, gap: 24 };

// Each vocabulary's header: its heading and description on the left, its Add at the top right
// whatever the description's length, and the same space above the list on every tab.
export const HeadersMatch = meta.story({
  args: { path: "/training/administration/equipment" },
  play: async ({ canvas }) => {
    const placement = await addPlacement(canvas, {
      list: "Equipment",
      add: "Add equipment",
      description: /^Equipment an exercise can need/,
    });
    await expect(placement).toEqual(HEADER);
  },
});

export const HeadersMatchActivityCategories = meta.story({
  args: { path: "/training/administration/activity-categories" },
  play: async ({ canvas }) => {
    const placement = await addPlacement(canvas, {
      list: "Activity categories",
      add: "Add activity category",
      description: /^The library groups exercises/,
    });
    await expect(placement).toEqual(HEADER);
  },
});

// Add equipment: a dialog with the name, sent once; the list shows the new item.
export const AddEquipment = meta.story({
  args: { path: "/training/administration/equipment" },
  play: async ({ canvas }) => {
    await listOf(canvas, "Equipment");
    await userEvent.click(canvas.getByRole("button", { name: "Add equipment" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Add equipment" }));
    await userEvent.type(dialog.getByRole("textbox", { name: "Name" }), "  Sandbag ");
    await userEvent.click(dialog.getByRole("button", { name: "Add" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(sent).toEqual([
      {
        capability: "createVocabularyItem",
        body: expect.objectContaining({ vocabulary: "equipment", name: "Sandbag" }),
      },
    ]);
    await expect(await screen.findByText("Sandbag added")).toBeVisible();
    const list = await listOf(canvas, "Equipment");
    await expect(await list.findByText("Sandbag")).toBeVisible();
  },
});

// A blank name is caught before anything is sent; a name another item has is refused under the
// field, with what was typed kept.
export const NameProblems = meta.story({
  args: { path: "/training/administration/equipment" },
  beforeEach: ({ msw }) => {
    msw.use(http.post(`${API}/createVocabularyItem`, nameTaken));
  },
  play: async ({ canvas }) => {
    await listOf(canvas, "Equipment");
    await userEvent.click(canvas.getByRole("button", { name: "Add equipment" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Add equipment" }));
    const name = dialog.getByRole("textbox", { name: "Name" });
    await userEvent.click(dialog.getByRole("button", { name: "Add" }));
    await expect(name).toHaveAccessibleDescription("Enter a name.");

    await userEvent.type(name, "barbell");
    await userEvent.click(dialog.getByRole("button", { name: "Add" }));
    await waitFor(() =>
      expect(name).toHaveAccessibleDescription("Another item in this list has this name."),
    );
    await expect(name).toHaveValue("barbell");
  },
});

// Rename opens the item's name in a dialog; the new name shows in the list.
export const Rename = meta.story({
  args: { path: "/training/administration/equipment" },
  play: async ({ canvas }) => {
    await listOf(canvas, "Equipment");
    await userEvent.click(
      (await actionsFor("Pull-up bar")).getByRole("menuitem", { name: "Rename" }),
    );
    const dialog = within(await screen.findByRole("dialog", { name: "Rename Pull-up bar" }));
    const name = dialog.getByRole("textbox", { name: "Name" });
    await expect(name).toHaveValue("Pull-up bar");
    await userEvent.clear(name);
    await userEvent.type(name, "Chin-up bar");
    await userEvent.click(dialog.getByRole("button", { name: "Save name" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(sent).toEqual([
      {
        capability: "renameVocabularyItem",
        body: expect.objectContaining({ name: "Chin-up bar", expectedVersion: 1 }),
      },
    ]);
    await expect(await canvas.findByText("Chin-up bar")).toBeVisible();
  },
});

// Retire first says what it does, and Cancel leaves the item be; confirmed, it says so. Restore
// acts at once, as it only undoes a retirement.
export const RetireAndRestore = meta.story({
  args: { path: "/training/administration/equipment" },
  play: async ({ canvas }) => {
    const list = await listOf(canvas, "Equipment");
    await userEvent.click((await actionsFor("Barbell")).getByRole("menuitem", { name: "Retire" }));
    const asked = within(await screen.findByRole("alertdialog", { name: "Retire Barbell?" }));
    await expect(asked.getByText(/stays on the exercises that already name it/)).toBeVisible();
    await userEvent.click(asked.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(sent).toEqual([]);

    await userEvent.click((await actionsFor("Barbell")).getByRole("menuitem", { name: "Retire" }));
    const confirm = within(await screen.findByRole("alertdialog", { name: "Retire Barbell?" }));
    await userEvent.click(confirm.getByRole("button", { name: "Retire" }));
    await expect(
      await screen.findByText("Barbell retired; not offered for new exercises"),
    ).toBeVisible();
    await waitFor(() =>
      expect(list.getAllByRole("listitem")[0]).toHaveTextContent("BarbellRetired"),
    );

    await userEvent.click((await actionsFor("Barbell")).getByRole("menuitem", { name: "Restore" }));
    await waitFor(() => expect(list.getAllByRole("listitem")[0]).not.toHaveTextContent("Retired"));
    await expect(sent.map(({ capability }) => capability)).toEqual([
      "retireVocabularyItem",
      "restoreVocabularyItem",
    ]);
  },
});

// Retire's confirmation, left open: it names the item and what retiring does, focus on Cancel.
export const RetireAsksFirst = meta.story({
  args: { path: "/training/administration/equipment" },
  play: async ({ canvas }) => {
    await listOf(canvas, "Equipment");
    await userEvent.click((await actionsFor("Barbell")).getByRole("menuitem", { name: "Retire" }));
    const asked = within(await screen.findByRole("alertdialog", { name: "Retire Barbell?" }));
    await expect(asked.getByRole("button", { name: "Cancel" })).toHaveFocus();
  },
});

// Activity categories keep the library's order, not the alphabet's.
export const ActivityCategories = meta.story({
  args: { path: "/training/administration/activity-categories" },
  play: async ({ canvas }) => {
    const list = await listOf(canvas, "Activity categories");
    await expect(list.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      "Strength",
      "Cardio",
      "DanceRetired",
    ]);
    await expect(canvas.getByRole("button", { name: "Add activity category" })).toBeVisible();
  },
});

export const NoFamiliesYet = meta.story({
  args: { path: "/training/administration/families" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No exercise families yet.")).toBeVisible();
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Exercise families" }),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Add exercise family" })).toBeVisible();
  },
});

// Muscle groups and performance fields, read-only, with the reason they ship with releases. Each
// shows its id, as the code that defines it names it by that.
export const BuiltIn = meta.story({
  args: { path: "/training/administration/built-in" },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/ship with Wellkin releases, because artwork or behaviour/),
    ).toBeVisible();
    const fields = await listOf(canvas, "Performance fields");
    await expect(fields.getAllByRole("listitem")[0]).toHaveTextContent("Repetitionsrepetitions");
    await expect(await listOf(canvas, "Muscle groups")).toBeTruthy();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

// Someone who isn't an administrator gets the page-not-found state, as though nothing were here.
export const NotAnAdministrator = meta.story({
  args: { path: "/training/administration/equipment" },
  beforeEach: ({ msw }) => {
    msw.use(http.post(`${API}/listVocabularies`, () => failure("forbidden", 403)));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("navigation")).toBeNull();
    await expect(canvas.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
  },
});

export const FailsToLoad = meta.story({
  args: { path: "/training/administration/equipment" },
  beforeEach: ({ msw }) => {
    msw.use(http.post(`${API}/listVocabularies`, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    // After the one retry a failure that might pass gets.
    await expect(await canvas.findByRole("alert", {}, { timeout: 4000 })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeVisible();
  },
});

// On a phone the header, Add and each row's menu still fit, names wrapping rather than clipping:
// Add goes under the description, at its own width, the list the same space below it.
export const Narrow = meta.story({
  args: { path: "/training/administration/equipment" },
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const list = rectOf(await canvas.findByRole("list", { name: "Equipment" }));
    const add = canvas.getByRole("button", { name: "Add equipment" });
    const about = rectOf(canvas.getByText(/^Equipment an exercise can need/));
    await expect(add).toBeVisible();
    await expect(rectOf(add).top).toBeGreaterThanOrEqual(about.bottom);
    await expect(rectOf(add).width).toBeLessThan(about.width);
    await expect(list.top - rectOf(add).bottom).toBeGreaterThanOrEqual(HEADER.gap);
  },
});
