import { delay, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { failure, SET_ROUTINE_FAVOURITE, starKept } from "../exercises-page.fixtures.tsx";
import { at, type Canvas, listOf, rows } from "./routine-filters.fixtures.tsx";
import {
  DESKTOP,
  focusByKeyboard,
  FRAME,
  idsOf,
  opened,
  pageOf,
  PHONE,
  ROUTINES,
  RoutedRoutines,
  routineNamed,
  routinesApi,
} from "./routines-page.fixtures.tsx";
import type { StoryRoutine } from "./story-routine.fixtures.ts";

// The user's favourite routines: the star on a row and on a routine's page, and the list of them.

const meta = preview.meta({
  title: "Training/Routines/Favourites",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

/** Expects `text` announced: said by a live region, out of sight. */
const expectAnnounced = async (canvas: Canvas, text: string) => {
  const said = await canvas.findByText(text);
  await expect(said).toHaveAttribute("role", "status");
  await expect(said).toHaveClass("sr-only");
};
const starOf = (canvas: Canvas, name: string) =>
  canvas.getByRole("button", { name: `Favourite ${name}` });
/** Expects each row to end in its star, with room for a finger: 44px each way. */
const expectStarsAtTheEnd = async (list: Canvas) => {
  for (const star of list.getAllByRole("button", { name: /^Favourite / })) {
    const { right, width, height } = star.getBoundingClientRect();
    await expect(right).toBeCloseTo(star.closest("li")?.getBoundingClientRect().right ?? 0);
    await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
};
const pressed = (star: HTMLElement, on: boolean) =>
  expect(star).toHaveAttribute("aria-pressed", String(on));

// A row's star marks a routine, Wellkin's or the user's own, without opening it.
export const FromTheList = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await pressed(starOf(list, "Full body one"), true);
    // Whatever a row leaves out: Tuesday routine has only its name and marks.
    await expectStarsAtTheEnd(list);
    const star = starOf(list, "Easy run");
    await pressed(star, false);
    await userEvent.click(star);
    await expectAnnounced(canvas, "Easy run added to favourites.");
    await pressed(star, true);
    await userEvent.click(starOf(list, "Tuesday routine"));
    await expectAnnounced(canvas, "Tuesday routine added to favourites.");
    await expect(canvas.queryByRole("heading", { level: 2, name: "Easy run" })).toBeNull();
    await starKept(star);
    await userEvent.click(star);
    await expectAnnounced(canvas, "Easy run removed from favourites.");
    await pressed(star, false);
  },
});

// The star beside a routine's name is the list's own, and changes at once.
export const FromItsPage = meta.story({
  args: { entries: [pageOf("Deadlift day")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Deadlift day");
    const star = starOf(canvas, "Deadlift day");
    await userEvent.click(star);
    await pressed(star, true);
    await expectAnnounced(canvas, "Deadlift day added to favourites.");
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    const list = await listOf(canvas);
    await pressed(starOf(list, "Deadlift day"), true);
  },
});

// Before Wellkin has kept it, the star already shows the change.
export const ChangesAtOnce = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(SET_ROUTINE_FAVOURITE, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    const star = starOf(await listOf(canvas), "Easy run");
    await userEvent.click(star);
    await waitFor(() => pressed(star, true));
  },
});

let fail: () => void;
/** The first change is not kept until the story calls `fail`; the next one is. */
const failingOnce = () => {
  const failed = new Promise<void>((resolve) => {
    fail = resolve;
  });
  let calls = 0;
  return http.post(SET_ROUTINE_FAVOURITE, async () => {
    if (++calls > 1) return undefined;
    await failed;
    return failure("internal", 500);
  });
};

// The star goes back, with an error that offers to try again.
export const FailsToSave = meta.story({
  parameters: { board: "67-states" },
  beforeEach: ({ msw }) => {
    msw.use(failingOnce());
  },
  play: async ({ canvas }) => {
    const star = starOf(await listOf(canvas), "Easy run");
    await userEvent.click(star);
    await waitFor(() => pressed(star, true));
    fail();
    const body = within(document.body);
    await expect(await body.findByText("Something went wrong. Nothing was saved.")).toBeVisible();
    await pressed(star, false);
    await expect(canvas.queryByText("Easy run added to favourites.")).toBeNull();
  },
});
export const FailsThenRetries = meta.story({
  beforeEach: FailsToSave.input.beforeEach,
  play: async ({ canvas }) => {
    const star = starOf(await listOf(canvas), "Easy run");
    await userEvent.click(star);
    fail();
    await userEvent.click(await within(document.body).findByRole("button", { name: "Retry" }));
    await expectAnnounced(canvas, "Easy run added to favourites.");
    await pressed(star, true);
  },
});

// Favourites joins All and Yours: only the user's favourites, under their headings, and kept in
// the address. The user's own among them still says Yours.
export const OnlyFavourites = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Favourites" }));
    await waitFor(() =>
      expect(rows(list)).toEqual(["Full body one", "Upper body superset", "First runs"]),
    );
    await expect(
      list.getByRole("link", { name: "Upper body superset" }).closest("li"),
    ).toHaveTextContent("Yours");
    await userEvent.click(list.getByRole("link", { name: "Upper body superset" }));
    await opened(canvas, "Upper body superset");
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    await expect(
      (await listOf(canvas)).getByRole("button", { name: "Favourites" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
});
export const PhoneOnlyFavourites = meta.story({
  args: at("?show=favourites"),
  globals: PHONE,
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(rows(list)).toHaveLength(3);
    await expectStarsAtTheEnd(list);
  },
});
export const SmallPhoneOnlyFavourites = meta.story({
  args: at("?show=favourites"),
  globals: { viewport: { value: "w320" } },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(rows(list)).toHaveLength(3);
    await expectStarsAtTheEnd(list);
  },
});

// One unmarked there leaves the list, and the keyboard keeps its place.
export const UnmarkedAmongFavourites = meta.story({
  args: at("?show=favourites"),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    starOf(list, "First runs").focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(rows(list)).toEqual(["Full body one", "Upper body superset"]));
    await expectAnnounced(canvas, "First runs removed from favourites.");
    await expect(document.body).not.toHaveFocus();
    await expect(document.activeElement).toHaveTextContent("2 routines");
  },
});

export const NoFavourites = meta.story({
  parameters: { board: "67-states" },
  args: at("?show=favourites"),
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(ROUTINES, "metric", undefined, { favourites: [] }));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(
      list.getByText("No favourites yet. Choose the star on a routine to add it."),
    ).toBeVisible();
    await expect(list.queryByRole("button", { name: "Clear search and filters" })).toBeNull();
  },
});
export const PhoneNoFavourites = meta.story({ ...NoFavourites.input, globals: PHONE });

const retired = (name: string): StoryRoutine => {
  const { full, summary } = routineNamed(name);
  const retiredAt = "2026-12-20T08:00:00.000Z";
  return { full: { ...full, retiredAt }, summary: { ...summary, retiredAt } };
};

// A favourite that is retired, or a Wellkin one that isn't ready, is listed only here.
export const RetiredFavourite = meta.story({
  beforeEach: ({ msw }) => {
    const { full, summary } = routineNamed("Easy run");
    const unready: StoryRoutine = {
      full: { ...full, ready: false },
      summary: { ...summary, ready: false, group: "not_ready" },
    };
    const others = ROUTINES.filter(
      ({ full: { name } }) => !["Boxing and core", "Easy run"].includes(name),
    );
    msw.use(
      ...routinesApi([...others, retired("Boxing and core"), unready], "metric", undefined, {
        favourites: idsOf("Boxing and core", "Easy run", "First runs"),
      }),
    );
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByRole("link", { name: "First runs" })).toBeVisible();
    await expect(list.queryByRole("link", { name: "Boxing and core" })).toBeNull();
    await expect(list.queryByRole("link", { name: "Easy run" })).toBeNull();
    await userEvent.click(list.getByRole("button", { name: "Favourites" }));
    const row = (await list.findByRole("link", { name: "Boxing and core" })).closest("li");
    await expect(row).toHaveTextContent("Yours · Retired");
    await expect(list.getByRole("link", { name: "Easy run" })).toBeVisible();
  },
});

export const StarHovered = meta.story({
  parameters: { board: "67-states" },
  play: async ({ canvas }) => hoverForShot(starOf(await listOf(canvas), "Full body two")),
});
export const StarFocused = meta.story({
  parameters: { board: "67-states" },
  play: async ({ canvas }) => focusByKeyboard(starOf(await listOf(canvas), "Full body two")),
});
