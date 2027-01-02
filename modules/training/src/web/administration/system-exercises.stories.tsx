import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { delay, HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { withLeaveGuards } from "../../../../../.storybook/leave-guards.tsx";
import preview from "../../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../../.storybook/token-colour.ts";
import { trainingMessages } from "../../../messages.ts";
import { exerciseOf, STORY_CHOICES, STORY_LIBRARY, summaryOf } from "../../../seed.ts";
import { FRAME, SMALL_PHONE } from "../routines/routines-page.fixtures.tsx";
import { AdministrationIndex, AdministrationLayout } from "./administration-layout.tsx";
import {
  EditSystemExercisePage,
  NewSystemExercisePage,
  SystemExercisesTab,
} from "./system-exercise-pages.tsx";

const API = "/api/capabilities/modules/training";
const USED_IN = `${API}/listRoutinesUsingExercise`;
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
    http.post(USED_IN, () => ok({ items: [] })),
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

const usedIn = (name: string, n: number, hasOlderMeaning = false) => ({
  id: `01963d40-0000-7000-8000-0000000009${String(n).padStart(2, "0")}`,
  name,
  hasOlderMeaning,
});
const USED = [usedIn("First runs", 1), usedIn("Upper body two", 2, true)];
const pushUpAt = { path: `/training/administration/exercises/${PUSH_UP.id}` };
const openRetire = async (canvas: ReturnType<typeof within>) => {
  await userEvent.click(await canvas.findByRole("button", { name: "Actions for Push-up" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
  return within(await screen.findByRole("alertdialog", { name: "Retire Push-up?" }));
};

/** Two routines, each leading to its own page; the one on an older meaning says so. */
const expectUsed = async (canvas: ReturnType<typeof within>) => {
  const list = within(await canvas.findByRole("list", { name: "Used in routines" }));
  const [first, second] = list.getAllByRole("listitem");
  await expect(within(first!).getByRole("link", { name: "First runs" })).toHaveAttribute(
    "href",
    `/training/administration/routines/${USED[0]!.id}`,
  );
  await expect(within(first!).queryByText(/older version/)).toBeNull();
  await expect(within(second!).getByRole("link", { name: "Upper body two" })).toBeVisible();
  await expect(within(second!).getByText("Uses an older version of this exercise")).toBeVisible();
};

const isHeld = async (canvas: ReturnType<typeof within>) => {
  const card = (await canvas.findByText("Movement")).closest(".card");
  if (!card) throw new Error("The exercise's facts aren't on a card");
  const edge =
    card.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(card).paddingRight);
  await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
  for (const part of card.querySelectorAll("dl, dd, svg")) {
    await expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(edge + 0.5);
  }
};
// The card holds its figures and facts wherever the page is narrow: beside the list, or beside the
// app's rail on the smallest phone.
export const CardBesideList = meta.story({
  args: pushUpAt,
  parameters: FRAME,
  globals: { viewport: { value: "w820" } },
  play: async ({ canvas }) => isHeld(canvas),
});
export const SmallPhoneCard = meta.story({
  args: pushUpAt,
  parameters: FRAME,
  globals: SMALL_PHONE,
  decorators: [
    (Story) => (
      <div className="pr-8 pl-24">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => isHeld(canvas),
});

// A system exercise's page lists the system routines that use it, and retiring it lists them again.
export const UsedInRoutines = meta.story({
  args: pushUpAt,
  beforeEach: ({ msw }) => {
    msw.use(http.post(USED_IN, () => ok({ items: USED })));
  },
  play: async ({ canvas }) => {
    await expectUsed(canvas);
    const confirm = await openRetire(canvas);
    await expectUsed(confirm);
    await expect(confirm.getByRole("button", { name: "Cancel" })).toHaveFocus();
  },
});

// As many as fill the confirmation: they scroll, and its actions stay in reach.
export const RetireUsedInMany = meta.story({
  args: pushUpAt,
  beforeEach: ({ msw }) => {
    const items = Array.from({ length: 40 }, (_, n) => usedIn(`Routine ${n + 1}`, n + 10));
    msw.use(http.post(USED_IN, () => ok({ items })));
  },
  play: async ({ canvas }) => {
    const confirm = await openRetire(canvas);
    await expect(await confirm.findByRole("link", { name: "Routine 40" })).toBeInTheDocument();
    const retire = confirm.getByRole("button", { name: "Retire" }).getBoundingClientRect();
    await expect(retire.bottom).toBeLessThanOrEqual(window.innerHeight);
  },
});

// None use it: the page says so, and the confirmation has nothing to add.
export const UsedInNone = meta.story({
  args: pushUpAt,
  play: async ({ canvas }) => {
    const section = within(await canvas.findByRole("region", { name: "Used in routines" }));
    await expect(await section.findByText("No system routine uses this exercise.")).toBeVisible();
    const confirm = await openRetire(canvas);
    await expect(confirm.queryByText(/routine/)).toBeNull();
  },
});

// It couldn't be loaded: both say so with Try again, and retiring still works.
export const UsedInFailed = meta.story({
  args: pushUpAt,
  beforeEach: ({ msw }) => {
    let isDown = true;
    msw.use(
      http.post(USED_IN, () => {
        if (!isDown) return ok({ items: USED });
        isDown = false;
        return HttpResponse.json({ ok: false, failure: { code: "internal" } }, { status: 500 });
      }),
    );
  },
  play: async ({ canvas }) => {
    const confirm = await openRetire(canvas);
    await expect(
      await confirm.findByText("The routines that use this exercise couldn't be loaded."),
    ).toBeVisible();
    // The icon stands beside the message, not above it.
    const alert = confirm.getByRole("alert");
    const icon = alert.querySelector("svg")?.getBoundingClientRect();
    await expect(icon?.bottom).toBeGreaterThan(
      within(alert)
        .getByText(/couldn't be loaded/)
        .getBoundingClientRect().top + 10,
    );
    await expect(icon?.top).toBeLessThan(
      within(alert).getByRole("button", { name: "Try again" }).getBoundingClientRect().top - 24,
    );
    await expect(confirm.getByRole("button", { name: "Retire" })).toBeEnabled();
    await userEvent.click(confirm.getByRole("button", { name: "Try again" }));
    await expectUsed(confirm);
  },
});

// Not known yet: the confirmation holds back until it can say which routines use it.
export const UsedInLoading = meta.story({
  args: pushUpAt,
  beforeEach: ({ msw }) => {
    msw.use(http.post(USED_IN, async () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    const confirm = await openRetire(canvas);
    await expect(await confirm.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(confirm.getByRole("button", { name: "Retire" })).toBeDisabled();
  },
});
