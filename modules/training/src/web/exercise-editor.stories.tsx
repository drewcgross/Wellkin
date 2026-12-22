import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";
import preview from "../../../../.storybook/preview.tsx";
import { trainingMessages } from "../../messages.ts";
import { ACTIVITIES, exerciseOf, STORY_CHOICES } from "../../seed.ts";
import { EditExercisePage } from "./edit-exercise-page.tsx";
import { NewExercisePage } from "./new-exercise-page.tsx";

const API = "/api/capabilities";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

const ID = "01963d40-0000-7000-8000-000000000250";
const equipmentId = (name: string) =>
  STORY_CHOICES.equipment.find((item) => item.name === name)?.id;
const retiredBench = { id: "01963d40-0000-7000-8000-000000000199", name: "Bench", retired: true };
const retiredFamily = { id: "01963d40-0000-7000-8000-000000000399", name: "Hang", retired: true };

/** The user's own exercise, naming a retired family and a retired piece of equipment. */
const OWN = exerciseOf({
  id: ID,
  name: "Bench dip",
  origin: "private",
  description: "Dips off a bench.",
  family: retiredFamily,
  muscleGroups: { primary: ["triceps"], secondary: ["chest"] },
  equipmentRequirement: { kind: "needs", needs: [[retiredBench]] },
  performanceFields: ["repetitions", "load"],
  loadBasis: "total",
  version: 3,
});

// Where the editor leaves for, so a story can see it arrive.
function ExerciseDestination() {
  return <h1>Exercise {useParams().exercise}</h1>;
}

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      { path: "/training/exercises/new", Component: NewExercisePage },
      { path: "/training/exercises/:exercise/edit", Component: EditExercisePage },
      { path: "/training/exercises/:exercise", Component: ExerciseDestination },
      { path: "/training/exercises", Component: ExerciseDestination },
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
const failed = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const writeBody = z.looseObject({ id: z.string() });

/**
 * A fake Training API over one exercise: serves it and the choices, and records each write;
 * `answer` overrides how writes are answered.
 */
function fakeApi(stored = OWN, answer?: () => Response) {
  const requests: unknown[] = [];
  let current = stored;
  return {
    requests,
    replace: (exercise: typeof OWN) => {
      current = exercise;
    },
    handlers: [
      http.post(`${API}/modules/training/getExerciseChoices`, () =>
        ok({
          activityCategories: STORY_CHOICES.activityCategories,
          families: STORY_CHOICES.families,
        }),
      ),
      http.post(`${API}/modules/training/listEquipment`, () =>
        ok({ items: STORY_CHOICES.equipment }),
      ),
      http.post(`${API}/modules/training/getExercise`, () => ok(current)),
      http.post(`${API}/modules/training/createExercise`, async ({ request }) => {
        const body = writeBody.parse(await request.json());
        requests.push(body);
        return answer?.() ?? ok(exerciseOf({ ...body, name: "Created", origin: "private" }));
      }),
      http.post(`${API}/modules/training/editExercise`, async ({ request }) => {
        requests.push(writeBody.parse(await request.json()));
        if (answer) return answer();
        current = { ...current, version: current.version + 1 };
        return ok(current);
      }),
    ],
  };
}

let api = fakeApi();

const meta = preview.meta({
  title: "Training/Exercise editor",
  component: RoutedPage,
  args: { path: "/training/exercises/new" },
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });
const formOf = async (canvas: ReturnType<typeof within>, name: string) =>
  within(await canvas.findByRole("form", { name }));

// A new exercise needs only a name: the rest starts unspecified, and saving opens it.
export const NewNameOnly = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "New exercise");
    await expect(form.getByRole("radio", { name: "Not specified" })).toBeChecked();
    await expect(form.getByRole("radio", { name: "Both sides together" })).toBeChecked();
    await expect(form.queryByRole("group", { name: "Load counts" })).toBeNull();
    await userEvent.type(form.getByRole("textbox", { name: "Name" }), "Wall sit");
    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));

    await within(toastRegion()).findByText("Exercise added");
    await expect(api.requests).toEqual([
      expect.objectContaining({
        name: "Wall sit",
        equipmentRequirement: { kind: "unknown" },
        performanceFields: [],
        laterality: "bilateral",
      }),
    ]);
    await expect(await canvas.findByRole("heading", { name: /^Exercise 0/ })).toBeVisible();
  },
});

// Without a name nothing is sent, and the field says why.
export const NameRequired = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "New exercise");
    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));
    await expect(form.getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription(
      "Give the exercise a name.",
    );
    await expect(api.requests).toEqual([]);
  },
});

// Everything an exercise can say: an item in one need isn't offered for another; load and
// distance each bring their own choice; muscles are primary or secondary.
export const NewFullyDefined = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "New exercise");
    await userEvent.type(form.getByRole("textbox", { name: "Name" }), "Band-assisted pull-up");
    await userEvent.type(form.getByRole("textbox", { name: "Also called" }), "Assisted pull-up");
    await userEvent.type(
      form.getByRole("textbox", { name: "How to do it" }),
      "Loop the band.{Enter}Pull up.",
    );
    await userEvent.selectOptions(form.getByRole("combobox", { name: "Activity" }), "Strength");
    await userEvent.selectOptions(form.getByRole("combobox", { name: "Family" }), "Pull-up");
    await userEvent.selectOptions(form.getByRole("combobox", { name: "Lats" }), "Primary");
    await userEvent.selectOptions(form.getByRole("combobox", { name: "Biceps" }), "Secondary");

    await userEvent.click(form.getByRole("radio", { name: "Needs equipment" }));
    const first = within(form.getByRole("group", { name: "Need 1" }));
    await userEvent.selectOptions(first.getByRole("combobox"), "Pull-up bar");
    await userEvent.click(form.getByRole("button", { name: "Add a need" }));
    const second = within(form.getByRole("group", { name: "Need 2" }));
    await expect(
      within(second.getByRole("combobox")).queryByRole("option", { name: "Pull-up bar" }),
    ).toBeNull();
    await userEvent.selectOptions(second.getByRole("combobox"), "Resistance band");

    await userEvent.click(form.getByRole("checkbox", { name: "Repetitions" }));
    await userEvent.click(form.getByRole("checkbox", { name: "Load" }));
    await userEvent.click(form.getByRole("radio", { name: "Load per implement" }));
    await userEvent.click(form.getByRole("checkbox", { name: "Distance" }));
    await expect(form.getByRole("radio", { name: "Kilometers or miles" })).toBeChecked();
    await userEvent.click(form.getByRole("checkbox", { name: "Distance" }));
    await expect(form.queryByRole("group", { name: "Distance shown in" })).toBeNull();
    await userEvent.click(form.getByRole("radio", { name: "One side at a time" }));

    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));
    await within(toastRegion()).findByText("Exercise added");
    await expect(api.requests).toEqual([
      {
        id: expect.any(String),
        name: "Band-assisted pull-up",
        alternateNames: ["Assisted pull-up"],
        description: "",
        instructions: ["Loop the band.", "Pull up."],
        activityCategoryId: ACTIVITIES.strength.id,
        familyId: STORY_CHOICES.families[0]?.id,
        muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
        equipmentRequirement: {
          kind: "needs",
          needs: [[equipmentId("Pull-up bar")], [equipmentId("Resistance band")]],
        },
        performanceFields: ["repetitions", "load"],
        laterality: "unilateral",
        loadBasis: "per_implement",
        distanceScale: null,
      },
    ]);
  },
});

// Choosing Needs equipment without choosing any says what to do.
export const NeedsWithoutEquipment = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "New exercise");
    await userEvent.type(form.getByRole("textbox", { name: "Name" }), "Wall sit");
    await userEvent.click(form.getByRole("radio", { name: "Needs equipment" }));
    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));
    await expect(form.getByRole("group", { name: "Equipment" })).toHaveAccessibleDescription(
      "Choose the equipment it needs, or another option.",
    );
    await expect(api.requests).toEqual([]);
  },
});

// A save that fails for no fault of the form keeps it, and Retry resends the same exercise,
// id and all, so it is stored once.
export const SaveFailed = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(OWN, () => failed("internal", 500));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "New exercise");
    await userEvent.type(form.getByRole("textbox", { name: "Name" }), "Wall sit");
    await userEvent.click(form.getByRole("button", { name: "Add exercise" }));
    const region = toastRegion();
    await userEvent.click(await within(region).findByRole("button", { name: "Retry" }));
    await waitFor(() => expect(api.requests).toHaveLength(2));
    await expect(api.requests[1]).toEqual(api.requests[0]);
    await expect(form.getByRole("textbox", { name: "Name" })).toHaveValue("Wall sit");
  },
});

// The editor opens the user's exercise as it is. A retired family or item it names stays, marked,
// but retired items are never offered anew.
export const EditKeepsRetired = meta.story({
  args: { path: `/training/exercises/${ID}/edit` },
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "Edit exercise");
    await expect(form.getByRole("textbox", { name: "Name" })).toHaveValue("Bench dip");
    await expect(form.getByRole("combobox", { name: "Family" })).toHaveDisplayValue(
      "Hang (retired)",
    );
    await expect(form.getByRole("combobox", { name: "Triceps" })).toHaveDisplayValue("Primary");
    await expect(form.getByRole("radio", { name: "Needs equipment" })).toBeChecked();
    const need = within(form.getByRole("group", { name: "Need 1" }));
    await expect(need.getByText("Bench (retired)")).toBeVisible();
    await expect(
      within(need.getByRole("combobox")).queryByRole("option", { name: /Bench/ }),
    ).toBeNull();
    await expect(form.getByRole("radio", { name: "Total load" })).toBeChecked();

    await userEvent.type(form.getByRole("textbox", { name: "Name" }), "es");
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await within(toastRegion()).findByText("Exercise updated");
    await expect(api.requests).toEqual([
      expect.objectContaining({
        id: ID,
        expectedVersion: 3,
        name: "Bench dipes",
        familyId: retiredFamily.id,
        equipmentRequirement: { kind: "needs", needs: [[retiredBench.id]] },
      }),
    ]);
    await expect(await canvas.findByRole("heading", { name: `Exercise ${ID}` })).toBeVisible();
  },
});

// A rule the server enforces shows inline on its field, never as a toast.
export const RuleViolation = meta.story({
  args: { path: `/training/exercises/${ID}/edit` },
  beforeEach: ({ msw }) => {
    api = fakeApi(OWN, () =>
      failed("rule_violation", 422, {
        violations: [{ field: "activityCategoryId", rule: "retired" }],
      }),
    );
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "Edit exercise");
    await userEvent.selectOptions(form.getByRole("combobox", { name: "Activity" }), "Cardio");
    await userEvent.click(form.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(form.getByRole("combobox", { name: "Activity" })).toHaveAccessibleDescription(
        "This was retired since you chose it. Choose something else.",
      ),
    );
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
  },
});

// Saving over a newer version offers Reload, which brings it in and keeps what the user changed.
export const Conflict = meta.story({
  args: { path: `/training/exercises/${ID}/edit` },
  beforeEach: ({ msw }) => {
    api = fakeApi(OWN, () => failed("conflict", 409, { currentVersion: 4 }));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await formOf(canvas, "Edit exercise");
    const name = form.getByRole("textbox", { name: "Name" });
    await userEvent.clear(name);
    await userEvent.type(name, "Chair dip");
    await userEvent.click(form.getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await within(region).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    api.replace({ ...OWN, description: "Dips off a chair.", version: 4 });
    await userEvent.click(within(region).getByRole("button", { name: "Reload" }));

    await waitFor(() =>
      expect(form.getByRole("textbox", { name: "Description" })).toHaveValue("Dips off a chair."),
    );
    await expect(name).toHaveValue("Chair dip");
  },
});

// Wellkin's own exercises aren't the user's to edit.
export const NotYours = meta.story({
  args: { path: `/training/exercises/${ID}/edit` },
  beforeEach: ({ msw }) => {
    api = fakeApi(exerciseOf({ id: ID, name: "Push-up", equipmentRequirement: { kind: "none" } }));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("This exercise couldn't be found.")).toBeVisible();
    await expect(canvas.queryByRole("form")).toBeNull();
  },
});
