/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). What the routine groups stories share: the boards' widths, a story per board,
// and the plays' small helpers.
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { administratorHandler, frameHandlers } from "../../frame/app-frame.fixtures.tsx";
import { by } from "./derive.ts";
import { groupPath, GROUPS_PATH, type Init } from "./store.tsx";

const size = (width: number, height = 900) => ({
  name: `${width}`,
  styles: { width: `${width}px`, height: `${height}px` },
});
export const parameters = {
  layout: "fullscreen" as const,
  viewport: {
    options: {
      w320: size(320, 700),
      w390: size(390, 844),
      w416: size(416, 900),
      w486: size(486, 844),
      w720: size(720, 1100),
      w820: size(820, 1180),
      w1440: size(1440),
      w1920: size(1920, 1080),
    },
  },
};
export const handlers = () => [administratorHandler(), ...frameHandlers()];

/**
 * The phone boards draw no rail, and today's frame keeps it (#310). A page's phone board is shot
 * at 486 (416 for the 320 board), which leaves the page the board's width beside the 96px rail. A
 * sheet or dialog covers the rail, so its board is shot at 390.
 */
type Width = 320 | 390 | 416 | 486 | 720 | 820 | 1440 | 1920;

export type Play = () => Promise<void>;
export const WAIT = { timeout: 10_000 };

export const list = GROUPS_PATH;
export const story = (path: string, init: Init, width: Width, play: Play) => ({
  args: { path: path.startsWith("/") ? path : groupPath(path), init },
  globals: { viewport: { value: `w${width}` } },
  play: async () => {
    await play();
  },
});
/** A story that shows an approved board, named by its PNG. */
export const board = (
  claim: { board: string },
  path: string,
  init: Init,
  width: Width,
  play: Play,
) => ({ ...story(path, init, width, play), parameters: claim });

export const button = (name: string | RegExp) =>
  screen.findByRole<HTMLButtonElement>("button", { name }, WAIT);
export const nameField = () =>
  screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Name" }, WAIT);
export const click = async (name: string | RegExp) => userEvent.click(await button(name));
export const choose = async (menu: string | RegExp, item: string) => {
  await click(menu);
  await userEvent.click(await screen.findByRole("menuitem", { name: item }, WAIT));
};

export const says =
  (...texts: (string | RegExp)[]): Play =>
  async () => {
    for (const text of texts) await expect(await screen.findByText(text, {}, WAIT)).toBeVisible();
  };
export const heading =
  (name: string | RegExp): Play =>
  async () => {
    await expect(await screen.findByRole("heading", { name }, WAIT)).toBeVisible();
  };
export const status = (title: string, detail: string): Play => says(title, detail);
export const dialog =
  (name: string | RegExp, role = "dialog"): Play =>
  async () => {
    await expect(await screen.findByRole(role, { name }, WAIT)).toBeVisible();
  };
export const order =
  (...ids: string[]): Play =>
  async () => {
    await screen.findByRole("heading", { name: "Routines" }, WAIT);
    await waitFor(() =>
      expect([...document.querySelectorAll<HTMLElement>(".rr")].map((r) => r.dataset.id)).toEqual(
        ids,
      ),
    );
  };
export const all =
  (...plays: Play[]): Play =>
  async () => {
    for (const play of plays) await play();
  };
export const nameOf = (id: string) => by(id).name;

/** Tabs until `el` has focus, so it takes focus as a keyboard gives it. */
export async function tabTo(el: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== el; i++) await userEvent.tab();
  await expect(el).toHaveFocus();
}
