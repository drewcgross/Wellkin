import { toast } from "@wellkin/core/web";
import { http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_CHOICES, STORY_LIBRARY } from "../../seed.ts";
import type { Exercise } from "./exercises-query.ts";
import { api, failure, GET, ok, RoutedPage } from "./exercises-page.fixtures.tsx";

const API = "/api/capabilities";
const COPY = `${API}/modules/training/copyExercise`;
const pushUp = STORY_LIBRARY.find(({ name }) => name === "Push-up");
const copyBody = z.object({ id: z.string(), source: z.string() });
const getBody = z.object({ id: z.string() });

/**
 * The Training API, faked so Make a copy stores a private copy of its source, which then opens by
 * id; `fail` answers the first copies instead. Records each copy's request.
 */
function copyApi(fail = 0) {
  const requests: z.infer<typeof copyBody>[] = [];
  const copies = new Map<string, Exercise>();
  return {
    requests,
    handlers: [
      http.post(COPY, async ({ request }) => {
        const body = copyBody.parse(await request.json());
        requests.push(body);
        if (requests.length <= fail) return failure("internal", 500);
        const source = STORY_LIBRARY.find((exercise) => exercise.id === body.source);
        if (!source) return failure("not_found", 404);
        const copy: Exercise = { ...source, id: body.id, origin: "private", version: 1 };
        copies.set(copy.id, copy);
        return ok(copy);
      }),
      http.post(GET, async ({ request }) => {
        // Read from a clone: an exercise that isn't a copy falls through to the library's.
        const { id } = getBody.parse(await request.clone().json());
        const copy = copies.get(id);
        return copy ? ok(copy) : undefined;
      }),
      http.post(`${API}/modules/training/getExerciseChoices`, () =>
        ok({
          activityCategories: STORY_CHOICES.activityCategories,
          families: STORY_CHOICES.families,
        }),
      ),
      ...api(),
    ],
  };
}

let fake = copyApi();

const meta = preview.meta({
  title: "Training/Make a copy",
  component: RoutedPage,
  args: { path: `/training/exercises/${pushUp?.id}` },
  beforeEach: () => () => toast.dismissAll(),
});

const body = () => within(document.body);

// Make a copy of a Wellkin exercise: the copy, named as its source, opens in the editor at once.
export const CopyAWellkinExercise = meta.story({
  beforeEach: ({ msw }) => {
    fake = copyApi();
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Push-up" }));
    await userEvent.click(detail.getByRole("button", { name: "Make a copy" }));
    await expect(await body().findByText("Copy made. It's yours to change.")).toBeVisible();
    const form = within(await canvas.findByRole("form", { name: "Edit exercise" }));
    await expect(form.getByRole("textbox", { name: "Name" })).toHaveValue("Push-up");
  },
});

// Making the copy fails: an error offers Retry, which resends the same copy, so it's made once.
export const CopyFailsToMake = meta.story({
  beforeEach: ({ msw }) => {
    fake = copyApi(1);
    msw.use(...fake.handlers);
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Push-up" }));
    await userEvent.click(detail.getByRole("button", { name: "Make a copy" }));
    await expect(await body().findByText("Something went wrong. Nothing was saved.")).toBeVisible();
    await userEvent.click(await body().findByRole("button", { name: "Retry" }));
    await expect(await canvas.findByRole("form", { name: "Edit exercise" })).toBeVisible();
    const [first, retried] = fake.requests;
    await expect(retried).toEqual(first);
  },
});
