import { http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { STORY_LIBRARY } from "../../seed.ts";
import {
  api,
  failure,
  listOf,
  RETIRED,
  RoutedPage,
  SET_FAVOURITE,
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

// An exercise's page has Favourite in its header; the list's star follows it. A retired
// favourite still shows as one on its page.
export const FavouriteOnItsPage = meta.story({
  args: { path: `/training/exercises/${lunge?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [RETIRED.id]));
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Dumbbell lunge" }));
    const favourite = detail.getByRole("button", { name: "Favourite" });
    await expect(favourite).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(favourite);
    await waitFor(() => expect(favourite).toHaveAttribute("aria-pressed", "true"));
    const list = await listOf(canvas);
    await expect(list.getByRole("button", { name: "Favourite Dumbbell lunge" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
});

// A retired favourite is not listed, even among favourites, but its page still shows it marked.
export const RetiredFavourite = meta.story({
  args: { path: `/training/exercises/${RETIRED.id}?show=favourites` },
  beforeEach: ({ msw }) => {
    msw.use(...api(STORY_LIBRARY, [RETIRED.id]));
  },
  play: async ({ canvas }) => {
    const detail = within(await canvas.findByRole("region", { name: "Air squat" }));
    await expect(detail.getByRole("button", { name: "Favourite" })).toHaveAttribute(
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
