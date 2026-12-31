import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { exerciseOf, STORY_LIBRARY } from "../../seed.ts";
import {
  api,
  failure,
  listOf,
  RETIRED,
  RoutedPage,
  SET_FAVOURITE,
  starKept,
} from "./exercises-page.fixtures.tsx";

const [, squat, lunge, pushUp] = STORY_LIBRARY;

const meta = preview.meta({ title: "Training/Favourites", component: RoutedPage });

/** Expects `text` announced: said by a live region, out of sight. */
const expectAnnounced = async (canvas: ReturnType<typeof within>, text: string) => {
  const said = await canvas.findByText(text);
  await expect(said).toHaveAttribute("role", "status");
  await expect(said).toHaveClass("sr-only");
};

// A row's star marks the exercise a favourite without opening it, and says so; pressed again, it
// unmarks it.
export const FavouriteFromTheList = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const star = list.getByRole("button", { name: "Favourite Push-up" });
    await expect(star).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(star);
    await waitFor(() => expect(star).toHaveAttribute("aria-pressed", "true"));
    await expectAnnounced(canvas, "Push-up added to favourites.");
    await expect(canvas.getByText("Choose an exercise to see how it's done.")).toBeVisible();
    await expect(list.getByRole("link", { name: /^Push-up/ })).not.toHaveAttribute("aria-current");

    await starKept(star);
    await userEvent.click(star);
    await waitFor(() => expect(star).toHaveAttribute("aria-pressed", "false"));
    await expectAnnounced(canvas, "Push-up removed from favourites.");
  },
});

// Favourites shows only the user's favourites, with the search still applying; the choice is in
// the address, so it survives opening an exercise; All shows the whole library again.
export const ShowOnlyFavourites = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [pushUp?.id ?? "", squat?.id ?? ""]));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const show = within(list.getByRole("group", { name: "Show" }));
    await userEvent.click(show.getByRole("button", { name: "Favourites" }));
    await expect(show.getByRole("button", { name: "Favourites" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(list.getByRole("status")).toHaveTextContent("2 exercises");
    const rows = list.getAllByRole("listitem").map((row) => within(row).getByRole("link"));
    await expect(rows.map((link) => link.firstChild?.textContent)).toEqual([
      "Barbell back squat",
      "Push-up",
    ]);
    await userEvent.type(list.getByRole("searchbox", { name: "Search exercises" }), "press");
    await expect(list.getByRole("status")).toHaveTextContent("1 exercise");

    await userEvent.click(list.getByRole("link", { name: /^Push-up/ }));
    await canvas.findByRole("region", { name: "Push-up" });
    const back = within((await listOf(canvas)).getByRole("group", { name: "Show" }));
    await expect(back.getByRole("button", { name: "Favourites" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await userEvent.click(back.getByRole("button", { name: "All" }));
    await userEvent.clear((await listOf(canvas)).getByRole("searchbox"));
    await expect((await listOf(canvas)).getByRole("status")).toHaveTextContent("7 exercises");
  },
});

// Unmarking an exercise while only favourites show takes it out of the list.
export const UnmarkWhileShowingFavourites = meta.story({
  args: { path: "/training/exercises?show=favourites" },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [pushUp?.id ?? "", squat?.id ?? ""]));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Favourite Push-up" }));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("1 exercise"));
    await expect(list.queryByRole("link", { name: /^Push-up/ })).toBeNull();
    await expectAnnounced(canvas, "Push-up removed from favourites.");
  },
});

// No favourites yet: Favourites says how to add some.
export const NoFavouritesYet = meta.story({
  args: { path: "/training/exercises?show=favourites" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(
      list.getByText("No favourites yet. Mark exercises as favourites to find them here."),
    ).toBeVisible();
  },
});

/** The target a touch hits, whatever the star's own size. */
const TARGET = 44;

/** Expects `star` just after the name's last line, on that line. */
const expectBesideName = async (star: HTMLElement, name: HTMLElement) => {
  const line = [...name.getClientRects()].at(-1);
  if (!line) throw new Error("The name has a line");
  const target = star.getBoundingClientRect();
  await expect(target.left).toBeGreaterThanOrEqual(line.right);
  await expect(target.left - line.right).toBeLessThan(16);
  await expect(target.top).toBeLessThan(line.bottom);
  await expect(target.bottom).toBeGreaterThan(line.top);
};

const starOf = (button: HTMLElement) => {
  const star = button.querySelector("svg");
  if (!star) throw new Error("A favourite draws a star");
  return star;
};

// An exercise's page has the same star as the list, icon-only and borderless, beside its name and
// not among its actions; the list's star follows it. Its name names the exercise, and shows as a
// tooltip on hover.
export const FavouriteOnItsPage = meta.story({
  args: { path: `/training/exercises/${lunge?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [RETIRED.id]));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Dumbbell lunge" });
    const detail = within(region);
    const name = detail.getByRole("heading", { name: "Dumbbell lunge" });
    const favourite = detail.getByRole("button", { name: "Favourite Dumbbell lunge" });
    await expect(favourite).toHaveTextContent("");
    await expect(getComputedStyle(favourite).borderTopWidth).toBe("0px");
    const target = favourite.getBoundingClientRect();
    await expect(target.width).toBeGreaterThanOrEqual(TARGET);
    await expect(target.height).toBeGreaterThanOrEqual(TARGET);
    // Beside the name, before Make a copy.
    await expectBesideName(favourite, name);
    const copy = detail.getByRole("button", { name: "Make a copy" });
    await expect(
      favourite.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent.hover(favourite);
    const tooltip = within(favourite.parentElement ?? favourite).getByRole("tooltip", {
      hidden: true,
    });
    await expect(tooltip).toHaveTextContent("Favourite");
    await expect(tooltip).toBeVisible();
    await expect(favourite).toHaveAttribute("aria-pressed", "false");
    const list = await listOf(canvas);
    const row = list.getByRole("button", { name: "Favourite Dumbbell lunge" });
    await expect(starOf(favourite).outerHTML).toBe(starOf(row).outerHTML);
    await userEvent.click(favourite);
    await waitFor(() => expect(favourite).toHaveAttribute("aria-pressed", "true"));
    await expect(row).toHaveAttribute("aria-pressed", "true");
    await expect(starOf(favourite).outerHTML).toBe(starOf(row).outerHTML);
    await expect(getComputedStyle(starOf(favourite)).color).toBe(
      getComputedStyle(starOf(row)).color,
    );
    // And back from the list: the page's star follows it.
    await starKept(row);
    await userEvent.click(row);
    await waitFor(() => expect(favourite).toHaveAttribute("aria-pressed", "false"));
  },
});

const LONG = exerciseOf({
  id: "01963d40-0000-7000-8000-000000000298",
  name: "Single-arm dumbbell Bulgarian split squat with contralateral overhead press and pause",
});

// A long name wraps; its star follows it, on its last line, and nothing runs past the page.
// Make a copy and the rest keep their place, below the name when there is no room beside it.
export const LongName = meta.story({
  args: { path: `/training/exercises/${LONG.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api([...STORY_LIBRARY, LONG]));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: LONG.name });
    const detail = within(region);
    const name = detail.getByRole("heading", { name: LONG.name });
    const star = detail.getByRole("button", { name: `Favourite ${LONG.name}` });
    await expect(name.getClientRects().length).toBeGreaterThan(1);
    await expectBesideName(star, name);
    const copy = detail.getByRole("button", { name: "Make a copy" }).getBoundingClientRect();
    const page = region.getBoundingClientRect();
    await expect(star.getBoundingClientRect().right).toBeLessThanOrEqual(page.right);
    await expect(copy.right).toBeLessThanOrEqual(page.right);
    await expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth);
  },
});

// The same, on a phone.
export const LongNameOnAPhone = meta.story({
  ...LongName.input,
  globals: { viewport: { value: "mobile1" } },
});

/** Expects the star by the name on the exercise `name`'s page `pressed` or not. */
const expectStarOnPage = async (
  canvas: ReturnType<typeof within>,
  name: string,
  pressed: boolean,
) => {
  const detail = within(await canvas.findByRole("region", { name }));
  await expect(await detail.findByRole("button", { name: `Favourite ${name}` })).toHaveAttribute(
    "aria-pressed",
    String(pressed),
  );
};

// An exercise's page at rest, not a favourite: the outlined star by its name.
export const NotFavourited = meta.story({
  args: { path: `/training/exercises/${lunge?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: ({ canvas }) => expectStarOnPage(canvas, "Dumbbell lunge", false),
});

// A favourite's page, with a short name and a long one.
export const Favourited = meta.story({
  args: { path: `/training/exercises/${lunge?.id}` },
  beforeEach: ({ msw }) => {
    const favourites = STORY_LIBRARY.filter(({ name }) => name === "Dumbbell lunge");
    msw.use(
      ...api(
        STORY_LIBRARY,
        favourites.map(({ id }) => id),
      ),
    );
  },
  play: ({ canvas }) => expectStarOnPage(canvas, "Dumbbell lunge", true),
});

export const LongNameFavourited = meta.story({
  args: { path: `/training/exercises/${LONG.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api([...STORY_LIBRARY, LONG], [LONG.id]));
  },
  play: ({ canvas }) => expectStarOnPage(canvas, LONG.name, true),
});

// A retired favourite is not listed, even among favourites, but its page still shows it marked.
export const RetiredFavourite = meta.story({
  args: { path: `/training/exercises/${RETIRED.id}?show=favourites` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [RETIRED.id]));
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Air squat" }));
    await expect(detail.getByRole("button", { name: "Favourite Air squat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const list = await listOf(canvas);
    await expect(list.queryByRole("link", { name: /^Air squat/ })).toBeNull();
  },
});

// Marking fails: the star stays as it was, and an error offers Retry, which keeps it.
export const FavouriteFailsToSave = meta.story({
  args: { path: "/training/exercises" },
  beforeEach: ({ msw }) => {
    let calls = 0;
    // The first press fails; Retry falls through to the faked API.
    msw.use(
      http.post(SET_FAVOURITE, () => (++calls === 1 ? failure("internal", 500) : undefined)),
      ...api(),
    );
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const star = list.getByRole("button", { name: "Favourite Run" });
    await userEvent.click(star);
    const body = within(document.body);
    await expect(await body.findByText("Something went wrong. Nothing was saved.")).toBeVisible();
    await expect(star).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(await body.findByRole("button", { name: "Retry" }));
    await waitFor(() => expect(star).toHaveAttribute("aria-pressed", "true"));
  },
});
