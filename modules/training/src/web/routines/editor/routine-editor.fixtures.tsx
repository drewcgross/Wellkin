// The routine editor in stories: opened on a routine, with the Training API faked so that what is
// saved is kept, and what was sent can be read.
import type { UnitSystem } from "@wellkin/core";
import { http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { z } from "zod";
import { summaryOf } from "../../../../seed.ts";
import { withMeanings } from "../../../routine/adopted-meaning.ts";
import { exercisesIn, routineStepsInput, StepKind } from "../../../routine/routine-document.ts";
import { isReady } from "../../../routine/routine-readiness.ts";
import {
  failure,
  FAVOURITES as LIST_FAVOURITES,
  GET as GET_EXERCISE,
  having,
  LIST as LIST_EXERCISES,
  ok,
} from "../../exercises-page.fixtures.tsx";
import type { Exercise } from "../../exercises-query.ts";
import type { Available } from "../../equipment-query.ts";
import { editRoutinePath } from "../../paths.ts";
import {
  GET,
  RoutedRoutines,
  routinesApi,
  type StoryRouter,
  type Canvas,
} from "../routines-page.fixtures.tsx";
import { LISTED } from "../story-exercises.fixtures.ts";
import { asRead, type StoryRoutine } from "../story-routine.fixtures.ts";
import { FAVOURITES, LIBRARY, LIBRARY_TAGS, usedExercise } from "./story-library.fixtures.ts";

const API = "/api/capabilities/modules/training";
export const CREATE = `${API}/createRoutine`;
export const EDIT = `${API}/editRoutine`;
const CREATE_SYSTEM = `${API}/createSystemRoutine`;
const EDIT_SYSTEM = `${API}/editSystemRoutine`;
const LIST_SYSTEM_EXERCISES = `${API}/listSystemExercises`;

const sentRoutine = z.object({
  id: z.string(),
  expectedVersion: z.number().optional(),
  name: z.string(),
  level: z.enum(["beginner", "intermediate", "advanced"]).nullable(),
  description: z.string().nullable(),
  note: z.string().nullable(),
  steps: routineStepsInput,
});
type SentRoutine = z.infer<typeof sentRoutine>;

/** What the editor's stories read: every save sent, in order. */
export interface Saves {
  all: SentRoutine[];
  last: () => SentRoutine;
}

export const newSaves = (): Saves => {
  const all: SentRoutine[] = [];
  return {
    all,
    last: () => {
      const last = all.at(-1);
      if (!last) throw new Error("Nothing was saved");
      return last;
    },
  };
};

const withoutMeaning = (step: object) =>
  Object.fromEntries(Object.entries(step).filter(([key]) => key !== "meaning"));

/** The steps `routine` was opened with, as a save sends them when nothing about them changed. */
export const stepsOf = ({ full }: StoryRoutine) =>
  routineStepsInput.parse(
    full.steps.map((step) =>
      withoutMeaning(
        step.kind === StepKind.Series ? { ...step, steps: step.steps.map(withoutMeaning) } : step,
      ),
    ),
  );

const idBody = z.object({ id: z.string() });

/** The Training API, faked: `routines` opened, saved and read again, and the boards' library. */
export function editorApi(
  routines: readonly StoryRoutine[],
  {
    unitSystem = "metric",
    saves = newSaves(),
    library = LIBRARY,
    losesReplies = 0,
    onStore,
    available = having(...LISTED),
    isAdministered = false,
  }: {
    unitSystem?: UnitSystem;
    saves?: Saves;
    library?: readonly Exercise[];
    /** How many saves, from the first, are stored though their reply is an error. */
    losesReplies?: number;
    /** Given what renames a stored routine, as a save from another device would. */
    onStore?: (rename: (id: string, name: string) => void) => void;
    /** The equipment the user has listed. */
    available?: Available;
    /** For an administrator, over Wellkin's routines and exercises, not the user's own. */
    isAdministered?: boolean;
  } = {},
) {
  const stored = new Map(routines.map(({ full }) => [full.id, full]));
  onStore?.((id, name) => {
    const was = stored.get(id);
    if (was) stored.set(id, { ...was, name, version: was.version + 1 });
  });
  let lost = 0;
  const store = async (request: Request) => {
    const { expectedVersion, ...sent } = sentRoutine.parse(await request.json());
    saves.all.push({ ...sent, expectedVersion });
    const was = stored.get(sent.id);
    if (was !== undefined && was.version !== expectedVersion) return failure("conflict", 409);
    const kept = new Map(exercisesIn(was?.steps ?? []).map((step) => [step.id, step.meaning]));
    // As the server does: a copy has what the saved step it came from does.
    for (const { id, copiedFrom } of exercisesIn(sent.steps)) {
      const meaning = copiedFrom === undefined ? undefined : kept.get(copiedFrom);
      if (meaning !== undefined && !kept.has(id)) kept.set(id, meaning);
    }
    // A version sent adopts what the exercise means now.
    const adopting = new Set(
      exercisesIn(sent.steps).flatMap(({ id, exerciseVersion }) =>
        exerciseVersion === undefined ? [] : [id],
      ),
    );
    const steps = withMeanings(sent.steps, ({ id, exerciseId }) =>
      adopting.has(id) ? usedExercise(exerciseId)?.meaning : kept.get(id),
    );
    const [first] = routines;
    const base = was ?? first?.full;
    if (!base) throw new Error("The story has no routine to make another from");
    const saved = {
      ...base,
      ...sent,
      name: sent.name.trim(),
      steps,
      exercises: [...new Set(exercisesIn(steps).map(({ exerciseId }) => exerciseId))].flatMap(
        (id) => {
          const used = usedExercise(id);
          return used ? asRead(used) : [];
        },
      ),
      ready: isReady(
        { name: sent.name, steps },
        (exerciseId) => usedExercise(exerciseId)?.state === "removed",
      ),
      version: (was?.version ?? 0) + 1,
    };
    stored.set(saved.id, saved);
    if (lost === losesReplies) return ok(saved);
    lost += 1;
    return failure("internal", 500);
  };
  return [
    http.post(LIST_FAVOURITES, () => ok({ exercises: FAVOURITES, routines: [] })),
    http.post(isAdministered ? LIST_SYSTEM_EXERCISES : LIST_EXERCISES, () =>
      ok({ items: library.map(summaryOf) }),
    ),
    http.post(GET_EXERCISE, async ({ request }) => {
      const { id } = idBody.parse(await request.json());
      const found = library.find((exercise) => exercise.id === id);
      return found ? ok(found) : failure("not_found", 404);
    }),
    http.post(GET, async ({ request }) => {
      const found = stored.get(idBody.parse(await request.json()).id);
      return found ? ok(found) : failure("not_found", 404);
    }),
    http.post(isAdministered ? CREATE_SYSTEM : CREATE, ({ request }) => store(request)),
    http.post(isAdministered ? EDIT_SYSTEM : EDIT, ({ request }) => store(request)),
    ...routinesApi(routines, unitSystem, available, {
      favourites: [],
      tags: LIBRARY_TAGS,
      isAdministered,
    }),
  ];
}

/** The app with the editor open at `at`: a routine's editor, or a path. */
export function EditorAt({
  at,
  from,
  onRouter,
}: {
  at: StoryRoutine | string;
  /** The page the editor was opened from, for the browser's Back. */
  from?: string;
  onRouter?: (router: StoryRouter) => void;
}) {
  return (
    <RoutedRoutines
      isUnderHeader
      entries={[...(from ? [from] : []), typeof at === "string" ? at : editRoutinePath(at.full.id)]}
      {...(onRouter && { onRouter })}
    />
  );
}

/** The card of the exercise step called `name`, in the order of the routine. */
export const press = async (canvas: Canvas, name: string | RegExp) =>
  userEvent.click(await canvas.findByRole("button", { name }));
/** The exercise of a series called `name`, with its letter. */
export const memberOf = async (canvas: Canvas, name: string) =>
  within(await canvas.findByRole("group", { name }));
/** The whole page: a menu, dialog or sheet shows over the story's own element. */
export const page = () => within(document.body);
export const dialog = async (name: string) => within(await page().findByRole("dialog", { name }));
export const sees = async (canvas: Canvas, text: string) =>
  expect(await canvas.findByText(text)).toBeVisible();

export const cardOf = async (canvas: Canvas, name: string | RegExp) =>
  within(await canvas.findByRole("region", { name }));

/** What stands above the steps while a value can't be saved, and while details are left out. */
export const FIX_ERRORS = "Fix the errors to save";
export const DETAILS_MISSING = "Required details missing";

/** Replaces what `field` holds with `text`, and leaves it. */
export async function retype(field: HTMLElement, text: string) {
  await userEvent.clear(field);
  if (text !== "") await userEvent.type(field, text);
  await userEvent.tab();
}

/** Chooses `item` in the menu `trigger` opens. */
export async function chooseIn(trigger: HTMLElement, item: string) {
  await userEvent.click(trigger);
  await userEvent.click(await within(document.body).findByRole("menuitem", { name: item }));
}

/** Saves the routine, and waits for it to be. */
export async function save(canvas: Canvas) {
  await userEvent.click(canvas.getByRole("button", { name: "Save" }));
  await expect(await canvas.findByText("Routine saved")).toBeVisible();
}
