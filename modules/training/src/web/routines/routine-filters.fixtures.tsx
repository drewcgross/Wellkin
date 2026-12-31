import { userEvent, within } from "storybook/test";
import { ROUTINES_PATH } from "../paths.ts";
import type { opened } from "./routines-page.fixtures.tsx";

// Finding the routine list's filters and results in a story.

export type Canvas = Parameters<typeof opened>[0];

/** The list at an address of its own. */
export const at = (search: string) => ({ entries: [`${ROUTINES_PATH}${search}`] });

export const listOf = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Routines" }));
export const panelOf = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Filters" }));
/** The routines listed, in order, without the link to a new one. */
export const rows = (list: Canvas) =>
  list
    .queryAllByRole("link")
    .map((link: HTMLElement) => link.textContent)
    .filter((name: string | null) => name !== "New routine");

/** Opens what the button called `name` leads to, where it doesn't stand beside the list. */
export async function openSheet(canvas: Canvas, name: "Filters" | "Muscles" = "Filters") {
  const list = await listOf(canvas);
  await userEvent.click(list.getByRole("button", { name }));
  return within(await canvas.findByRole("dialog", { name }));
}
