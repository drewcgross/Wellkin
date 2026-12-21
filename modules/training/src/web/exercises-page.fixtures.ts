// The Training API, faked over MSW for the stories of the Training page.
import { HttpResponse, http } from "msw";
import { z } from "zod";
import { exerciseOf, STORY_LIBRARY, summaryOf } from "../../seed.ts";

const API = "/api/capabilities";
export const LIST = `${API}/modules/training/listExercises`;
export const GET = `${API}/modules/training/getExercise`;
const VARIATIONS = `${API}/modules/training/listVariations`;

/** A retired exercise: not listed, but it still opens by id. */
export const RETIRED = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000299",
  name: "Air squat",
  retiredAt: "2026-02-10T08:00:00.000Z",
});

export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
export const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });
const getBody = z.object({ id: z.string() });

/**
 * The Training API, faked: the story library, plus a retired exercise that still opens by id; an
 * exercise's variations are the rest of its family in the library.
 */
export const api = (library = STORY_LIBRARY) => [
  http.post(LIST, () => ok({ items: library.map(summaryOf) })),
  http.post(GET, async ({ request }) => {
    const { id } = getBody.parse(await request.json());
    const found = [...library, RETIRED].find((exercise) => exercise.id === id);
    return found ? ok(found) : failure("not_found", 404);
  }),
  http.post(VARIATIONS, async ({ request }) => {
    const { id } = getBody.parse(await request.json());
    const open = [...library, RETIRED].find((exercise) => exercise.id === id);
    if (!open) return failure("not_found", 404);
    const items = library.filter(
      (exercise) =>
        open.family !== null && exercise.family?.id === open.family.id && exercise.id !== id,
    );
    return ok({
      items: items.map((exercise) => ({
        ...summaryOf(exercise),
        muscleGroups: exercise.muscleGroups,
      })),
    });
  }),
];
