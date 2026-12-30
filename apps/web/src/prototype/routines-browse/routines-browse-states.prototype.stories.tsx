/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). The states board (67-states): one story per cell a play can reach. The
// `States` story in routines-browse.prototype.stories.tsx claims the board.
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { frameHandlers } from "../../frame/app-frame.fixtures.tsx";
import type { Init } from "./page.tsx";
import { type Canvas, nameOf, PrototypeApp, size, VIEW, WAIT } from "./stories-kit.tsx";

const meta = preview.meta({
  title: "Prototype/Routines Browse States",
  component: PrototypeApp,
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        w320: size(320, 700),
        w390: size(390, 844),
        w820: size(820, 1180),
        w1440: size(1440, 900),
        w1920: size(1920, 1080),
      },
    },
  },
  args: { path: "/training/routines", init: {} },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

// ---------- 67: the states board's other cells, one story per state that a play can reach.
// Hover stories mark the element with hoverForShot: `pnpm shoot` moves the real mouse onto it.

/** Keyboard focus, so the focus ring shows: focus it, step back, then Tab onto it again. */
const keyFocus = async (el: HTMLElement) => {
  el.focus();
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}{Tab}");
  await expect(el).toHaveFocus();
};
type Find = (canvas: Canvas) => Promise<HTMLElement>;
const role =
  (r: string, name: string | RegExp): Find =>
  (canvas) =>
    canvas.findByRole(r, { name }, WAIT);
const focused = (init: Init, find: Find, width: keyof typeof VIEW = 1440) => ({
  args: { init },
  ...VIEW[width],
  play: async ({ canvas }: { canvas: Canvas }) => keyFocus(await find(canvas)),
});
const toastSays = async (canvas: Canvas, text: string) => {
  void canvas;
  await expect(await within(document.body).findByText(text, {}, WAIT)).toBeVisible();
};
const DEADLIFT = nameOf("d");

export const StatesStarFocus = meta.story(
  focused({}, role("button", new RegExp(`favourite.*${DEADLIFT}|${DEADLIFT}.*favourite`, "i"))),
);
export const StatesFavouriteError = meta.story({
  args: { init: { fail: "fav" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    const star = await role(
      "button",
      new RegExp(`favourite.*${DEADLIFT}|${DEADLIFT}.*favourite`, "i"),
    )(canvas);
    await userEvent.click(star);
    await toastSays(canvas, "Couldn’t save that. Try again.");
    await expect(star).toHaveAttribute("aria-pressed", "false");
  },
});
export const StatesEquipmentFocus = meta.story(
  focused(
    {},
    async (canvas) =>
      (await canvas.findAllByRole("button", { name: /^Fits your equipment/ }, WAIT))[0],
  ),
);
export const StatesGroupFocus = meta.story(focused({}, role("button", "Full body")));
export const StatesGroupClosed = meta.story({
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    const heading = await role("button", "Full body")(canvas);
    await userEvent.click(heading);
    await expect(heading).toHaveAttribute("aria-expanded", "false");
  },
});
export const StatesMusclePills = meta.story({
  args: { init: { names: true, work: ["chest"], avoid: ["abdominals"] } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await expect(await role("button", /^Chest, to work/)(canvas)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(await role("button", /^Abdominals, to avoid/)(canvas)).toBeVisible();
  },
});
export const StatesPillFocus = meta.story(focused({ names: true }, role("button", /^Chest$/)));
export const StatesChipFocus = meta.story(
  focused({ work: ["chest"] }, role("button", "Remove work chest")),
);
export const StatesTickFocus = meta.story(focused({}, role("checkbox", "Beginner")));
export const StatesPrevNextFocus = meta.story(
  focused({ open: "u" }, role("button", "Next routine")),
);
export const StatesPrevNextDisabled = meta.story({
  args: { init: { open: "cc" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await expect(await role("button", "Previous routine")(canvas)).toBeDisabled();
  },
});
export const StatesViewSetsFocus = meta.story(
  focused({ open: "u" }, role("button", /^View sets for/)),
);
export const StatesExerciseFocus = meta.story(
  focused({ open: "u" }, role("link", "Barbell back squat")),
);
export const StatesShowMoreFocus = meta.story(
  focused(
    { open: "nt" },
    async (canvas) => (await canvas.findAllByRole("button", { name: "Show more" }, WAIT))[0],
  ),
);
export const StatesShowLess = meta.story({
  args: { init: { open: "nt" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    const [more] = await canvas.findAllByRole("button", { name: "Show more" }, WAIT);
    await userEvent.click(more);
    await expect(more).toHaveTextContent("Show less");
  },
});
export const StatesReplaceFocus = meta.story(
  focused(
    { open: "fb" },
    async (canvas) => (await canvas.findAllByRole("button", { name: /^Replace/ }, WAIT))[0],
  ),
);
export const StatesGroupPillFocus = meta.story(
  focused({ col: "c1", open: "f2" }, role("button", nameOf("f1"))),
);
export const StatesCopying = meta.story({
  args: { init: { open: "u", fail: "hold" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await userEvent.click(await role("button", "Make a copy")(canvas));
    await expect(await role("button", "Copying…")(canvas)).toBeDisabled();
  },
});
export const StatesCopyError = meta.story({
  args: { init: { open: "u", fail: "copy" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await userEvent.click(await role("button", "Make a copy")(canvas));
    await toastSays(canvas, "Couldn’t copy this routine. Try again.");
    await expect(await role("button", "Make a copy")(canvas)).toBeEnabled();
  },
});
const retireFrom = async (canvas: Canvas) => {
  await userEvent.click(await role("button", "More actions")(canvas));
  await userEvent.click(
    await within(document.body).findByRole("menuitem", { name: "Retire" }, WAIT),
  );
};
export const StatesRetired = meta.story({
  args: { init: { open: "u" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await retireFrom(canvas);
    await toastSays(canvas, "Routine retired");
    await expect(
      await within(document.body).findByRole("button", { name: "Undo" }, WAIT),
    ).toBeVisible();
  },
});
export const StatesRetireError = meta.story({
  args: { init: { open: "u", fail: "retire" } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await retireFrom(canvas);
    await toastSays(canvas, "Couldn’t retire this routine. Try again.");
  },
});
export const FavouritesEmpty = meta.story({
  args: { init: { show: "favourites", fav: {} } },
  ...VIEW[1440],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await expect(
      await canvas.findByText(
        "No favourites yet. Choose the star on a routine to add it.",
        {},
        WAIT,
      ),
    ).toBeVisible();
  },
});

// ---------- Hover: the hover style shows only in a `pnpm shoot` shot (hoverForShot).
const hovered = (init: Init, find: Find, width: keyof typeof VIEW = 1440) => ({
  args: { init },
  ...VIEW[width],
  play: async ({ canvas }: { canvas: Canvas }) => {
    const el = await find(canvas);
    await hoverForShot(el);
    await expect(el).toHaveAttribute("data-shoot-hover");
  },
});
const STAR = role("button", new RegExp(`favourite.*${DEADLIFT}|${DEADLIFT}.*favourite`, "i"));

export const StatesRowHover = meta.story(
  hovered(
    {},
    async (canvas) => (await canvas.findAllByText(DEADLIFT, {}, WAIT))[0].closest("button")!,
  ),
);
export const StatesStarHover = meta.story(hovered({}, STAR));
export const StatesEquipmentHover = meta.story(
  hovered(
    {},
    async (canvas) =>
      (await canvas.findAllByRole("button", { name: /^Fits your equipment/ }, WAIT))[0],
  ),
);
export const StatesGroupHover = meta.story(hovered({}, role("button", "Full body")));
export const StatesFigureHover = meta.story(
  hovered({}, async (canvas) => {
    await role("button", "Full body")(canvas);
    const muscle = document.querySelector<HTMLElement>(
      'g.cursor-pointer > use[href$="abdominals"]',
    )?.parentElement;
    await expect(muscle).not.toBeNull();
    return muscle!;
  }),
);
export const StatesPillHover = meta.story(hovered({ names: true }, role("button", /^Chest$/)));
export const StatesChipHover = meta.story(
  hovered({ work: ["chest"] }, role("button", "Remove work chest")),
);
export const StatesPrevNextHover = meta.story(
  hovered({ open: "u" }, role("button", "Next routine")),
);
export const StatesViewSetsHover = meta.story(
  hovered({ open: "u" }, role("button", /^View sets for/)),
);
export const StatesExerciseHover = meta.story(
  hovered({ open: "u" }, role("link", "Barbell back squat")),
);
export const StatesReplaceHover = meta.story(
  hovered(
    { open: "fb" },
    async (canvas) => (await canvas.findAllByRole("button", { name: /^Replace/ }, WAIT))[0],
  ),
);
export const StatesGroupPillHover = meta.story(
  hovered({ col: "c1", open: "f2" }, role("button", nameOf("f1"))),
);
