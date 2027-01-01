// The Routine groups tab and its editor in stories, over a faked Training API.
import { http } from "msw";
import { screen, userEvent, within } from "storybook/test";
import { z } from "zod";
import { StoryFormats } from "../../../../../../.storybook/date-time-formats.ts";
import { compareNames } from "../../../by-name.ts";
import { failure, ok } from "../../exercises-page.fixtures.tsx";
import type { Canvas } from "../../routines/routines-page.fixtures.tsx";
import { EXERCISE } from "../../routines/story-exercises.fixtures.ts";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import { vocabulariesApi } from "../system-routines.fixtures.tsx";
import { inFull } from "./group-previews.fixtures.ts";
import { type GroupRoutine, standingOf } from "./groups-query.ts";
import { GROUP, ROUTINE, type StoredGroup } from "./story-groups.fixtures.ts";

const API = "/api/capabilities/modules/training";
export const LIST_GROUPS = `${API}/listSystemRoutineGroups`;
export const GET_GROUP = `${API}/getSystemRoutineGroup`;
export const CREATE_GROUP = `${API}/createRoutineGroup`;
export const EDIT_GROUP = `${API}/editRoutineGroup`;
export const RETIRE_GROUP = `${API}/retireRoutineGroup`;
export const RESTORE_GROUP = `${API}/restoreRoutineGroup`;
export const LIST_ROUTINES = `${API}/listSystemRoutines`;
export const GET_ROUTINE = `${API}/getRoutine`;
export const LIST_EXERCISES = `${API}/listSystemExercises`;
const PREFS = "/api/capabilities/core/prefs/get";

export const editorOf = ({ id }: { id: string }): string =>
  `${ADMINISTRATION_ROUTINE_GROUPS_PATH}/${id}`;
export const NEW_GROUP = `${ADMINISTRATION_ROUTINE_GROUPS_PATH}/new`;

const input = z.object({
  id: z.string(),
  expectedVersion: z.number().optional(),
  name: z.string(),
  level: z.enum(["beginner", "intermediate", "advanced"]).nullable(),
  description: z.string().nullable(),
  routines: z.array(z.string()),
});
export type SentGroup = z.output<typeof input>;
const idBody = z.object({ id: z.string(), expectedVersion: z.number().optional() });

export const violating = (field: string, rule: string) =>
  Response.json(
    {
      ok: false,
      error: {
        code: "rule_violation",
        message: "",
        correlationId: "story",
        details: { violations: [{ field, rule }] },
      },
    },
    { status: 422 },
  );

/** As much of an exercise as naming it takes, in the shape the list has. */
const EXERCISES = Object.values(EXERCISE).map(({ id, name }) => ({
  id,
  name: name ?? "",
  alternateNames: [],
  origin: "system",
}));

/**
 * Wellkin's `groups` over `routines`, faked: saving, retiring and restoring change them for as
 * long as the story lasts, by the server's rules. Notes in `sent` what each save asked for.
 */
export function groupsApi({
  groups = Object.values(GROUP),
  routines = Object.values(ROUTINE),
  sent = [],
}: {
  groups?: readonly StoredGroup[];
  routines?: readonly GroupRoutine[];
  sent?: SentGroup[];
} = {}) {
  let stored = [...groups];
  const shown = (group: StoredGroup) => {
    const now = group.routines.map(({ id }) => routines.find((each) => each.id === id));
    const its = now.filter((routine) => routine !== undefined);
    const { seen } = standingOf({ isRetired: group.retiredAt !== null }, its);
    return { ...group, routines: its, visible: seen !== null };
  };
  const put = (group: StoredGroup) => {
    stored = [...stored.filter(({ id }) => id !== group.id), group];
    return ok(shown(group));
  };
  const save = async (request: Request) => {
    const { expectedVersion, ...asked } = input.parse(await request.json());
    sent.push({ ...asked, ...(expectedVersion !== undefined && { expectedVersion }) });
    const earlier = stored.find(({ id }) => id === asked.id);
    if (expectedVersion !== undefined && !earlier) return failure("not_found", 404);
    if (earlier && earlier.version !== expectedVersion) return failure("conflict", 409);
    const isTaken = stored.some(
      ({ id, name }) => id !== asked.id && name.toLowerCase() === asked.name.trim().toLowerCase(),
    );
    if (isTaken) return violating("name", "name_taken");
    return put({
      ...asked,
      name: asked.name.trim(),
      routines: asked.routines.flatMap((id) => routines.find((each) => each.id === id) ?? []),
      retiredAt: earlier?.retiredAt ?? null,
      version: (earlier?.version ?? 0) + 1,
    });
  };
  const setRetired = async (request: Request, retiredAt: string | null) => {
    const { id, expectedVersion } = idBody.parse(await request.json());
    const found = stored.find((group) => group.id === id);
    if (!found) return failure("not_found", 404);
    if (found.version !== expectedVersion) return failure("conflict", 409);
    // One already so is left as it is, as the server does.
    if ((found.retiredAt === null) === (retiredAt === null)) return ok(shown(found));
    return put({ ...found, retiredAt, version: found.version + 1 });
  };
  return [
    vocabulariesApi,
    http.post(LIST_ROUTINES, () =>
      ok({ items: routines.toSorted((a, b) => compareNames(a.name, b.name)) }),
    ),
    http.post(GET_ROUTINE, async ({ request }) => {
      const { id } = idBody.parse(await request.json());
      const found = routines.find((routine) => routine.id === id);
      const full = found && inFull(found);
      return full ? ok(full) : failure("not_found", 404);
    }),
    http.post(LIST_EXERCISES, () => ok({ items: EXERCISES })),
    http.post(PREFS, () =>
      ok({ unitSystem: "metric", timeZone: "UTC", ...StoryFormats.Default, version: 1 }),
    ),
    http.post(LIST_GROUPS, () =>
      ok({ items: stored.toSorted((a, b) => compareNames(a.name, b.name)).map(shown) }),
    ),
    http.post(GET_GROUP, async ({ request }) => {
      const { id } = idBody.parse(await request.json());
      const found = stored.find((group) => group.id === id);
      return found ? ok(shown(found)) : failure("not_found", 404);
    }),
    http.post(CREATE_GROUP, ({ request }) => save(request)),
    http.post(EDIT_GROUP, ({ request }) => save(request)),
    http.post(RETIRE_GROUP, ({ request }) => setRetired(request, "2026-12-31T08:00:00.000Z")),
    http.post(RESTORE_GROUP, ({ request }) => setRetired(request, null)),
  ];
}

export const nameField = (canvas: Canvas) => canvas.findByRole("textbox", { name: "Name" });

/** The routines of the open group, in order. */
export const routinesShown = (canvas: Canvas): string[] =>
  within(canvas.getByRole("region", { name: "Routines" }))
    .queryAllByRole("button", { name: /^Reorder / })
    .map((handle) => (handle.getAttribute("aria-label") ?? "").replace("Reorder ", ""));

/** The routine library: beside the group, or in a sheet over it. */
export const libraryShown = async (canvas: Canvas) =>
  within(
    canvas.queryByRole("complementary", { name: "Routine library" }) ??
      (await screen.findByRole("dialog", { name: "Routine library" })),
  );

/** Opens the library, where it isn't open already. */
export async function openLibrary(canvas: Canvas) {
  await nameField(canvas);
  const add = canvas.queryByRole("button", { name: "Add routines" });
  if (add) await userEvent.click(add);
  return libraryShown(canvas);
}

/** Adds a routine from the library, and closes it. */
export async function addRoutine(canvas: Canvas, name: string) {
  const library = await openLibrary(canvas);
  await userEvent.click(await library.findByRole("button", { name: `Add ${name}` }));
  await userEvent.click(library.getByRole("button", { name: /^(Done|Close routine library)$/ }));
}

/** Opens the preview of the routine called `name` in the group. */
export async function previewOf(canvas: Canvas, name: string) {
  await userEvent.click(await canvas.findByRole("button", { name }));
  return previewShown(canvas, name);
}
export const previewShown = async (canvas: Canvas, name: string) =>
  within(
    canvas.queryByRole("complementary", { name: "Routine preview" }) ??
      (await screen.findByRole("dialog", { name })),
  );

/** Opens the menu of the routine called `name` in the group. */
export async function menuOf(canvas: Canvas, name: string) {
  await userEvent.click(await canvas.findByRole("button", { name: `Actions for ${name}` }));
  return within(await canvas.findByRole("menu"));
}
