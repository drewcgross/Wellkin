import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { exerciseOf, STORY_LIBRARY, summaryOf } from "../../seed.ts";
import { api, GET, LIST, listOf, ok, RoutedPage } from "./exercises-page.fixtures.tsx";

const API = "/api/capabilities";
// The story library's own exercise.
const OWN_ID = "01963d40-0000-7000-8000-000000000207";
const pushUp = STORY_LIBRARY.find(({ name }) => name === "Push-up");
const listBody = z.object({ includeRetired: z.boolean().optional() });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

/**
 * The Training API, faked over the user's own exercise, which retires and restores: listed only
 * with Show retired once retired.
 */
function ownApi() {
  let own = exerciseOf({
    id: OWN_ID,
    name: "Deficit push-up",
    origin: "private",
    activityCategory: null,
    equipmentRequirement: { kind: "unknown" },
  });
  const library = () => STORY_LIBRARY.map((exercise) => (exercise.id === own.id ? own : exercise));
  const setRetired = (retiredAt: string | null) => {
    own = { ...own, retiredAt, version: own.version + 1 };
    return ok(own);
  };
  return [
    http.post(LIST, async ({ request }) => {
      const { includeRetired } = listBody.parse(await request.json());
      const items = library().filter((exercise) => includeRetired || exercise.retiredAt === null);
      return ok({ items: items.map(summaryOf) });
    }),
    http.post(GET, () => ok(own)),
    http.post(`${API}/modules/training/retireExercise`, () =>
      setRetired("2026-03-01T08:00:00.000Z"),
    ),
    http.post(`${API}/modules/training/restoreExercise`, () => setRetired(null)),
    ...api(),
  ];
}

const meta = preview.meta({
  title: "Training/Own exercises",
  component: RoutedPage,
  beforeEach: () => () => toast.dismissAll(),
});

// The user's own exercise: Edit beside its name, Retire behind its menu, and with no description
// a way to add one. Retiring takes it out of the library and offers Restore; Show retired lists
// it again, marked; Restore brings it back.
export const OwnExercise = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...ownApi());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Deficit push-up" }));
    await expect(detail.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `/training/exercises/${OWN_ID}/edit`,
    );
    await expect(detail.getByRole("link", { name: "Add a description" })).toBeVisible();
    await userEvent.click(detail.getByRole("button", { name: "Actions for Deficit push-up" }));
    await userEvent.click(await canvas.findByRole("menuitem", { name: "Retire" }));
    await within(toastRegion()).findByText("Exercise retired");

    await expect(await detail.findByRole("button", { name: "Restore" })).toBeVisible();
    await expect(detail.getByText(/Retired: it isn't listed/)).toBeVisible();
    const list = await listOf(canvas);
    await waitFor(() => expect(list.queryByRole("link", { name: /^Deficit push-up/ })).toBeNull());
    await userEvent.click(list.getByRole("button", { name: "Filters" }));
    await userEvent.click(list.getByRole("checkbox", { name: "Show retired" }));
    await expect(list.getByRole("checkbox", { name: "Show retired" })).toBeChecked();
    await expect(await list.findByRole("link", { name: /^Deficit push-up/ })).toHaveTextContent(
      "YoursRetired",
    );

    await userEvent.click(detail.getByRole("button", { name: "Restore" }));
    await within(toastRegion()).findByText("Exercise restored");
    await expect(
      await detail.findByRole("button", { name: "Actions for Deficit push-up" }),
    ).toBeVisible();
  },
});

// Wellkin's own exercises offer no way to change them.
export const SystemExerciseHasNoActions = meta.story({
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Push-up" }));
    await expect(detail.queryByRole("link", { name: "Edit" })).toBeNull();
    await expect(detail.queryByRole("button", { name: /^Actions for/ })).toBeNull();
    await expect(detail.queryByRole("link", { name: "Add a description" })).toBeNull();
  },
});

// New exercise heads the library.
export const NewExerciseAtTheHead = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("link", { name: "New exercise" })).toHaveAttribute(
      "href",
      "/training/exercises/new",
    );
  },
});

// The user's own exercise with nothing optional yet: every add action draws the same plus, in the
// same text style and colour, with the same target, whether it opens the editor (a link), a field
// in place or a dialog.
export const AddActionsMatch = meta.story({
  args: { path: `/training/exercises/${OWN_ID}` },
  beforeEach: ({ msw }) => {
    msw.use(...ownApi());
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Deficit push-up" }));
    const references = within(await detail.findByRole("region", { name: "References" }));
    const actions = [
      detail.getByRole("link", { name: "Add a description" }),
      await detail.findByRole("button", { name: "Add a tag" }),
      references.getByRole("button", { name: "Add a video link" }),
      references.getByRole("button", { name: "Add an image" }),
    ];
    const [first, ...rest] = actions.map((action) => ({
      plus: action.querySelector("svg")?.outerHTML,
      style: ["color", "font-size", "font-weight", "min-height"].map((property) =>
        getComputedStyle(action).getPropertyValue(property),
      ),
    }));
    await expect(first?.plus).toBeDefined();
    for (const action of rest) await expect(action).toEqual(first);
  },
});
