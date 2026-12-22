import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { withLeaveGuards } from "../../../../../.storybook/leave-guards.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../../.storybook/token-colour.ts";
import { trainingMessages } from "../../../messages.ts";
import { exerciseOf, STORY_CHOICES, STORY_LIBRARY, summaryOf } from "../../../seed.ts";
import { AdministrationIndex, AdministrationLayout } from "./administration-layout.tsx";
import {
  EditSystemExercisePage,
  NewSystemExercisePage,
  SystemExercisesTab,
} from "./system-exercise-pages.tsx";

const API = "/api/capabilities/modules/training";
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

function RoutedCatalogue({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      {
        path: "/training/administration",
        Component: AdministrationLayout,
        children: [
          { path: "/training/administration", Component: AdministrationIndex },
          { path: "/training/administration/exercises/new", Component: NewSystemExercisePage },
          {
            path: "/training/administration/exercises/:exercise?",
            Component: SystemExercisesTab,
          },
          {
            path: "/training/administration/exercises/:exercise/edit",
            Component: EditSystemExercisePage,
          },
        ],
      },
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
const listBody = z.object({ includeRetired: z.boolean().optional() });
const idBody = z.looseObject({ id: z.string() });

// The story library's system exercises, one from the baseline and the rest an administrator's.
const SYSTEM = STORY_LIBRARY.filter(({ origin }) => origin === "system");
const PUSH_UP = SYSTEM.find(({ name }) => name === "Push-up") ?? exerciseOf({ id: "", name: "" });
const sent: { capability: string; body: unknown }[] = [];

/** The Training API as an administrator sees it, over a copy of the system exercises. */
const api = () => {
  let exercises = [...SYSTEM];
  sent.length = 0;
  const write = (capability: string, apply: (body: z.infer<typeof idBody>) => Response) =>
    http.post(`${API}/${capability}`, async ({ request }) => {
      const body = idBody.parse(await request.json());
      sent.push({ capability, body });
      return apply(body);
    });
  const setRetired = (id: string, retiredAt: string | null) => {
    exercises = exercises.map((exercise) =>
      exercise.id === id ? { ...exercise, retiredAt, version: exercise.version + 1 } : exercise,
    );
    return ok(exercises.find((exercise) => exercise.id === id));
  };
  return [
    http.post(`${API}/listVocabularies`, () =>
      ok({ activityCategories: [], equipment: [], families: [] }),
    ),
    http.post(`${API}/listSystemExercises`, async ({ request }) => {
      const { includeRetired } = listBody.parse(await request.json());
      const items = exercises.filter((exercise) => includeRetired || exercise.retiredAt === null);
      return ok({
        items: items.map((exercise) => ({
          ...summaryOf(exercise),
          catalogueKey: exercise === PUSH_UP ? "push-up" : null,
        })),
      });
    }),
    http.post(`${API}/getExercise`, async ({ request }) => {
      const { id } = idBody.parse(await request.json());
      return ok(exercises.find((exercise) => exercise.id === id));
    }),
    http.post(`${API}/listReferenceLinks`, () => ok({ items: [] })),
    http.post(`${API}/getExerciseChoices`, () =>
      ok({
        activityCategories: STORY_CHOICES.activityCategories,
        families: STORY_CHOICES.families,
      }),
    ),
    http.post(`${API}/listEquipment`, () => ok({ items: STORY_CHOICES.equipment })),
    write("retireSystemExercise", ({ id }) => setRetired(id, "2026-03-01T08:00:00.000Z")),
    write("restoreSystemExercise", ({ id }) => setRetired(id, null)),
    write("createSystemExercise", (body) => {
      const created = exerciseOf({ id: body.id, name: "Wall sit" });
      exercises = [...exercises, created];
      return ok(created);
    }),
  ];
};

const meta = preview.meta({
  title: "Training/Administration/Exercises",
  component: RoutedCatalogue,
  args: { path: "/training/administration" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    return () => toast.dismissAll();
  },
});

const listOf = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("navigation", { name: "Exercises" }));

// The catalogue opens on Exercises: every system exercise, with New exercise at the head and
// nothing of the administrator's own (favourites, equipment) beside them.
export const Exercises = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(canvas.getByRole("link", { name: "Exercises", current: "page" })).toBeVisible();
    await expect(list.getByRole("link", { name: "New exercise" })).toHaveAttribute(
      "href",
      "/training/administration/exercises/new",
    );
    await expect(list.getByRole("link", { name: /^Push-up/ })).toHaveAttribute(
      "href",
      `/training/administration/exercises/${PUSH_UP.id}`,
    );
    await expect(list.queryByRole("link", { name: /^Deficit push-up/ })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /favourite/i })).toBeNull();
    await expect(canvas.getByText(/Choose a system exercise/)).toBeVisible();
  },
});

// A system exercise's page: Edit beside its name and Retire behind its menu, without Favourite or
// Copy; licensing waits for Add an image's dialog (AddImageWithLicensing). Retire first says it
// leaves every user's library; confirmed, it takes it off the list and offers Restore; Show retired
// lists it again; Restore brings it back at once.
export const RetireAndRestore = meta.story({
  args: { path: `/training/administration/exercises/${PUSH_UP.id}` },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const detail = within(await canvas.findByRole("region", { name: "Push-up" }));
    await expect(await detail.findByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `/training/administration/exercises/${PUSH_UP.id}/edit`,
    );
    await expect(detail.queryByRole("button", { name: /Copy/ })).toBeNull();
    await expect(detail.queryByRole("button", { name: /^Favourite/ })).toBeNull();
    await expect(await detail.findByRole("region", { name: "References" })).toBeVisible();
    await expect(detail.queryByText(/Image licensing is the administrator's/)).toBeNull();

    await userEvent.click(detail.getByRole("button", { name: "Actions for Push-up" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
    const confirm = within(await screen.findByRole("alertdialog", { name: "Retire Push-up?" }));
    await expect(confirm.getByText(/leaves every user's library/)).toBeVisible();
    await expect(sent).toEqual([]);
    await userEvent.click(confirm.getByRole("button", { name: "Retire" }));
    await expect(await detail.findByRole("button", { name: "Restore" })).toBeVisible();
    await expect(detail.getByText(/not listed in any user's library/)).toBeVisible();
    await waitFor(() => expect(list.queryByRole("link", { name: /^Push-up/ })).toBeNull());

    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await userEvent.click(list.getByRole("checkbox", { name: "Show retired" }));
    await expect(await list.findByRole("link", { name: /^Push-up/ })).toBeVisible();
    await userEvent.click(detail.getByRole("button", { name: "Restore" }));
    await waitFor(() => expect(detail.queryByRole("button", { name: "Restore" })).toBeNull());
    await expect(sent.map(({ capability }) => capability)).toEqual([
      "retireSystemExercise",
      "restoreSystemExercise",
    ]);
  },
});

// A new system exercise needs its activity and whether it needs equipment, not only a name.
export const NewNeedsActivityAndEquipment = meta.story({
  args: { path: "/training/administration/exercises/new" },
  play: async ({ canvas }) => {
    const form = within(await canvas.findByRole("form", { name: "New exercise" }));
    await userEvent.type(form.getByRole("textbox", { name: "Name" }), "Wall sit");
    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));
    await expect(form.getByRole("combobox", { name: "Activity" })).toHaveAccessibleDescription(
      "Choose the activity.",
    );
    await expect(sent).toEqual([]);

    await userEvent.selectOptions(form.getByRole("combobox", { name: "Activity" }), "Strength");
    await userEvent.click(form.getByRole("radio", { name: "No equipment" }));
    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));
    await waitFor(() =>
      expect(sent).toEqual([
        {
          capability: "createSystemExercise",
          body: expect.objectContaining({
            name: "Wall sit",
            equipmentRequirement: { kind: "none" },
          }),
        },
      ]),
    );
    await expect(await canvas.findByRole("region", { name: "Wall sit" })).toBeVisible();
  },
});

const pushUpImage = (n: number) => ({
  id: `01963d40-0000-7000-8000-0000000007${String(n).padStart(2, "0")}`,
  thumbnail: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="${tokenTextColour(n === 1 ? "text-primary" : "text-warning")}"/></svg>`,
  )}`,
});

// A system exercise with nothing in its References yet: only the two add actions, together.
export const ReferencesToAdd = meta.story({
  args: { path: `/training/administration/exercises/${PUSH_UP.id}` },
  play: async ({ canvas }) => {
    const references = within(await canvas.findByRole("region", { name: "References" }));
    const actions = within(references.getByRole("group", { name: "Add to references" }));
    await expect(actions.getByRole("button", { name: "Add a video link" })).toBeVisible();
    await expect(actions.getByRole("button", { name: "Add an image" })).toBeVisible();
  },
});

// A system exercise's links and images, with the add actions after them.
export const ReferencesWithItems = meta.story({
  args: { path: `/training/administration/exercises/${PUSH_UP.id}` },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/getExercise`, () =>
        ok({ ...PUSH_UP, images: [pushUpImage(1), pushUpImage(2)] }),
      ),
      http.post(`${API}/listReferenceLinks`, () =>
        ok({
          items: [
            {
              id: "01963d40-0000-7000-8000-000000000801",
              url: "https://www.youtube.com/watch?v=IODxDxX7oi4",
              label: "Form check",
              version: 1,
            },
          ],
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const references = within(await canvas.findByRole("region", { name: "References" }));
    await expect(await references.findByRole("link", { name: /^Form check/ })).toBeVisible();
    await expect(references.getByRole("button", { name: "Image 2 of 2" })).toBeVisible();
    await expect(references.getByRole("button", { name: "Add an image" })).toBeVisible();
  },
});

// Adding an image to a system exercise: the dialog gives the limits and the administrator's
// licensing duty before any file is chosen.
export const AddImageWithLicensing = meta.story({
  args: { path: `/training/administration/exercises/${PUSH_UP.id}` },
  play: async ({ canvas }) => {
    const references = within(await canvas.findByRole("region", { name: "References" }));
    await userEvent.click(references.getByRole("button", { name: "Add an image" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Add an image" }));
    await expect(dialog.getByText(/^Up to 5 images/)).toBeVisible();
    await expect(
      dialog.getByText(
        "Image licensing is the administrator's responsibility: add only images Wellkin has the right to use.",
      ),
    ).toBeVisible();
  },
});
