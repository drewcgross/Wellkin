import { getResponse, http, type RequestHandler } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { failure } from "../exercises-page.fixtures.tsx";
import { opened, type Canvas } from "./routines-page.fixtures.tsx";

// What a story does with a routine's own actions: copying, retiring and restoring it.

export const button = (canvas: Canvas, name: string) => canvas.getByRole("button", { name });
/** Toasts show over the page, outside the story's own element. */
export const body = () => within(document.body);
export const expectFocusOn = (canvas: Canvas, name: string) =>
  waitFor(() => expect(canvas.getByRole("heading", { level: 2, name })).toHaveFocus());

export const copyFrom = async (canvas: Canvas, name: string) => {
  await opened(canvas, name);
  await userEvent.click(button(canvas, "Make a copy"));
};
export const retireFrom = async (canvas: Canvas, name: string) => {
  await opened(canvas, name);
  await userEvent.click(button(canvas, "More actions"));
  await userEvent.click(await canvas.findByRole("menuitem", { name: "Retire" }));
};

/**
 * Makes what `path` does fail the first time, as `code`, once `until` has come, and notes what
 * each try sent.
 */
export const failingOnce = (
  path: string,
  code: "internal" | "conflict" | "rule_violation",
  until: Promise<void> = Promise.resolve(),
) => {
  const sent: unknown[] = [];
  const handler = http.post(path, async ({ request }) => {
    sent.push(await request.clone().json());
    if (sent.length > 1) return undefined;
    await until;
    return failure(code, 500);
  });
  return { sent, handler };
};

/**
 * Has `api` do what `path` asks each time, but loses the first reply, or those of the tries
 * numbered in `lost`: the user is told it failed. The others get `answer`, or else what `api`
 * does. Notes what each try sent.
 */
export const losingReplies = (
  path: string,
  api: readonly RequestHandler[],
  { lost = [1], answer }: { lost?: readonly number[]; answer?: () => Response } = {},
) => {
  const sent: unknown[] = [];
  const handler = http.post(path, async ({ request }) => {
    sent.push(await request.clone().json());
    if (!lost.includes(sent.length)) return answer?.();
    await getResponse([...api], request.clone());
    return failure("internal", 500);
  });
  return { sent, handler };
};
