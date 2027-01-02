import { delay, http, type HttpHandler } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { failure } from "../exercises-page.fixtures.tsx";
import { ROUTINES_PATH } from "../paths.ts";
import { at, listOf, rows } from "./routine-filters.fixtures.tsx";
import {
  type Canvas,
  changed,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  groupPageOf,
  LIST_GROUPS,
  opened,
  pageIn,
  pageOf,
  PHONE,
  RoutedRoutines,
  ROUTINES,
  routinesApi,
  SMALL_PHONE,
} from "./routines-page.fixtures.tsx";
import { FULL_BODY, SPLIT } from "./story-groups.fixtures.ts";
import type { StoryRoutine } from "./story-routine.fixtures.ts";

const meta = preview.meta({
  title: "Training/Routines/Groups",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

const togetherIn = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Made to go together" }));
const groupPage = async (canvas: Canvas, name: string) =>
  within(await canvas.findByRole("article", { name }));
const inGroup = (canvas: Canvas) =>
  within(canvas.getByRole("navigation", { name: "In this group" }));
const namesIn = (place: Canvas) =>
  place
    .getAllByRole("link")
    .map((link: HTMLElement) => link.textContent)
    .filter((name: string | null) => name !== "All routines");

/** `ROUTINES`, with the one called `name` retired. */
const withRetired = (name: string) =>
  ROUTINES.map((routine) =>
    routine.full.name === name
      ? changed(routine, { retiredAt: "2026-02-01T08:00:00.000Z" })
      : routine,
  );

const showsFullBody = async ({ canvas }: { canvas: Canvas }) => {
  const page = await groupPage(canvas, "Three-day full body");
  await expect(
    page.getByText(/^Wellkin · Beginner · 3 routines · About 30\smin each$/),
  ).toBeVisible();
  await expect(page.getByText("Glutes", { selector: "span" }).closest("li")).toHaveTextContent(
    "9 sets",
  );
  await expect(namesIn(page)).toEqual(["Full body one", "Full body two", "Full body three"]);
};
export const Group = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  play: showsFullBody,
});
export const PhoneGroup = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  globals: PHONE,
  play: showsFullBody,
});
// Too narrow for the figures beside the muscles, or beside a routine.
export const SmallPhoneGroup = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  globals: SMALL_PHONE,
  play: showsFullBody,
});

const showsFullBodyTwo = async ({ canvas }: { canvas: Canvas }) => {
  await opened(canvas, "Full body two");
  await expect(canvas.getByRole("link", { name: "Three-day full body" })).toBeVisible();
  await expect(canvas.getByText("2 of 3")).toBeVisible();
  await expect(namesIn(inGroup(canvas))).toEqual([
    "Full body one",
    "Full body two",
    "Full body three",
  ]);
  await expect(inGroup(canvas).getByRole("link", { current: "page" })).toHaveTextContent(
    "Full body two",
  );
  await expect(canvas.queryByText("Part of")).toBeNull();
};
export const RoutineInGroup = meta.story({
  args: { entries: [pageIn(FULL_BODY, "Full body two")] },
  play: showsFullBodyTwo,
});
export const PhoneRoutineInGroup = meta.story({
  args: { entries: [pageIn(FULL_BODY, "Full body two")] },
  globals: PHONE,
  play: async (context) => {
    await showsFullBodyTwo(context);
    await expect(context.canvas.getByText("Next")).toBeVisible();
  },
});

// A group's page, and each routine in it, lead back to where the user was before.
export const ThroughAGroup = meta.story({
  play: async ({ canvas }) => {
    const card = (await togetherIn(canvas)).getByRole("link", { name: "Three-day full body" });
    await userEvent.click(card);
    const page = await groupPage(canvas, "Three-day full body");
    await expect(canvas.getByRole("article")).toHaveFocus();
    await userEvent.click(page.getByRole("link", { name: "Full body one" }));
    await expect(await opened(canvas, "Full body one")).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Next routine" }));
    await opened(canvas, "Full body two");
    await userEvent.click(inGroup(canvas).getByRole("link", { name: "Full body three" }));
    await opened(canvas, "Full body three");
    await expect(canvas.getByText("3 of 3")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Three-day full body" }));
    const again = await groupPage(canvas, "Three-day full body");
    await expect(again.getByRole("link", { name: "Full body three" })).toHaveFocus();
    await userEvent.click(again.getByRole("link", { name: "All routines" }));
    await expect(
      (await togetherIn(canvas)).getByRole("link", { name: "Three-day full body" }),
    ).toHaveFocus();
  },
});

// Opened from the results, a routine follows them, and says which group it is part of.
export const FromARoutine = meta.story({
  args: { entries: [{ pathname: pageOf("Lower body strength"), search: "?level=intermediate" }] },
  play: async ({ canvas }) => {
    await opened(canvas, "Lower body strength");
    await expect(canvas.queryByRole("navigation", { name: "In this group" })).toBeNull();
    await userEvent.click(await canvas.findByRole("link", { name: "Upper and lower split" }));
    const page = await groupPage(canvas, "Upper and lower split");
    await expect(namesIn(page)).toEqual([
      "Back to results",
      "Upper body strength",
      "Lower body strength",
    ]);
    await userEvent.click(page.getByRole("link", { name: "Back to results" }));
    await expect(rows(await listOf(canvas))).toContain("Lower body strength");
  },
});

export const PartOfFocused = meta.story({
  args: { entries: [pageOf("Upper body strength")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Upper body strength");
    // It can come a moment after the routine, which doesn't wait for its groups.
    const partOf = await canvas.findByRole("link", { name: "Upper and lower split" });
    await focusByKeyboard(partOf);
    await expect(partOf).toHaveFocus();
  },
});

// In one group, it still leads to the others it is in.
const alsoIn = { ...SPLIT, names: ["Full body two", ...SPLIT.names] };
export const InSeveral = meta.story({
  args: { entries: [pageIn(FULL_BODY, "Full body two")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(undefined, undefined, undefined, { groups: [FULL_BODY, alsoIn] }));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Full body two");
    await expect(canvas.getByText("2 of 3")).toBeVisible();
    await expect(canvas.getAllByRole("link", { name: "Three-day full body" })).toHaveLength(1);
    const other = canvas.getByRole("link", { name: "Upper and lower split" });
    await expect(other.closest("p")).toHaveTextContent(/^Part of\s*Upper and lower split$/);
    await userEvent.click(other);
    await groupPage(canvas, "Upper and lower split");
  },
});
export const PhoneInSeveral = meta.story({
  ...InSeveral.input,
  globals: PHONE,
  play: async ({ canvas }) => {
    await opened(canvas, "Full body two");
    await expect(canvas.getByText("Part of")).toBeVisible();
  },
});

// A copy is the user's own: in no group, nor following its order.
export const Copied = meta.story({
  args: { entries: [groupPageOf(SPLIT)] },
  play: async ({ canvas }) => {
    const page = await groupPage(canvas, "Upper and lower split");
    await userEvent.click(page.getByRole("link", { name: "Lower body strength" }));
    await opened(canvas, "Lower body strength");
    await userEvent.click(canvas.getByRole("button", { name: "Make a copy" }));
    await opened(canvas, "Lower body strength (copy)");
    await expect(canvas.queryByRole("navigation", { name: "In this group" })).toBeNull();
    await expect(canvas.queryByText("Part of")).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Next routine" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});

const LONGER: StoryRoutine["summary"]["time"] = {
  low: { value: 45 * 60_000, unit: "ms" },
  high: { value: 45 * 60_000, unit: "ms" },
  estimated: true,
};
// It leaves the group's list, count, time and muscles, and what the others say of the group.
export const OneRetired = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  beforeEach: ({ msw }) => {
    // The longest of the three, so the group's time says whether it is counted.
    const routines = withRetired("Full body two").map(({ full, summary }) =>
      full.name === "Full body two"
        ? { full, summary: { ...summary, time: LONGER } }
        : { full, summary },
    );
    msw.use(...routinesApi(routines));
  },
  play: async ({ canvas }) => {
    const page = await groupPage(canvas, "Three-day full body");
    await expect(page.getByText(/2 routines · About 30\smin each$/)).toBeVisible();
    await expect(page.queryByText("Hamstrings", { selector: "span" })).toBeNull();
    await userEvent.click(page.getByRole("link", { name: "Full body one" }));
    await opened(canvas, "Full body one");
    await expect(canvas.getByText("1 of 2")).toBeVisible();
    await expect(namesIn(inGroup(canvas))).toEqual(["Full body one", "Full body three"]);
  },
});
// Even by an address that names the group.
export const RetiredRoutine = meta.story({
  args: { entries: [pageIn(FULL_BODY, "Full body two")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(withRetired("Full body two")));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Full body two");
    await expect(canvas.queryByRole("link", { name: /Three-day full body/ })).toBeNull();
    await expect(canvas.queryByRole("navigation", { name: "In this group" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});

// One of its two routines is retired, so users don't see the group: nothing names it.
export const Hidden = meta.story({
  args: { entries: [groupPageOf(SPLIT)] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(withRetired("Upper body strength")));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "This routine group isn't available" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "See all routines" }));
    await expect(namesIn(await togetherIn(canvas))).toEqual([
      "Three-day full body",
      "Alongside running",
    ]);
    await userEvent.click(
      (await listOf(canvas)).getByRole("link", { name: "Lower body strength" }),
    );
    await opened(canvas, "Lower body strength");
    await expect(canvas.queryByText("Part of")).toBeNull();
  },
});

// They stand over the whole list only: a search or a filter is for routines.
export const NotWhileNarrowed = meta.story({
  play: async ({ canvas }) => {
    await togetherIn(canvas);
    const list = await listOf(canvas);
    const together = () => canvas.queryByRole("region", { name: "Made to go together" });
    await userEvent.type(list.getByRole("searchbox"), "body");
    await waitFor(() => expect(together()).toBeNull());
    await userEvent.clear(list.getByRole("searchbox"));
    await togetherIn(canvas);
    await userEvent.click(list.getByRole("button", { name: "Favourites" }));
    await waitFor(() => expect(together()).toBeNull());
    await userEvent.click(list.getByRole("button", { name: "All" }));
    await togetherIn(canvas);
  },
});
export const NotWhileFiltered = meta.story({
  args: at("?level=beginner"),
  play: async ({ canvas }) => {
    await expect(rows(await listOf(canvas))).toContain("Full body one");
    await expect(canvas.queryByRole("region", { name: "Made to go together" })).toBeNull();
  },
});
export const NoGroups = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(undefined, undefined, undefined, { groups: [] }));
  },
  play: async ({ canvas }) => {
    await expect(rows(await listOf(canvas))).toContain("Full body one");
    await expect(canvas.queryByText("Made to go together")).toBeNull();
  },
});

export const Loading = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST_GROUPS, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});
export const Failed = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST_GROUPS, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("button", { name: "Try again" })).toBeVisible();
    await expect(canvas.queryByRole("article")).toBeNull();
  },
});
export const TriedAgain = meta.story({
  args: { entries: [groupPageOf(FULL_BODY)] },
  beforeEach: ({ msw }) => {
    let isDown = true;
    msw.use(
      http.post(LIST_GROUPS, () => {
        if (!isDown) return undefined;
        isDown = false;
        return failure("internal", 500);
      }),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Try again" }));
    await groupPage(canvas, "Three-day full body");
  },
});
// A routine waits for the groups only where its address says it is read in one.
const WAITING_GROUPS = ({ msw }: { msw: { use: (...handlers: HttpHandler[]) => void } }) => {
  msw.use(http.post(LIST_GROUPS, () => delay("infinite")));
};
export const LoadingOnARoutine = meta.story({
  args: { entries: [pageOf("Full body two")] },
  beforeEach: WAITING_GROUPS,
  play: async ({ canvas }) => {
    await opened(canvas, "Full body two");
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});
export const LoadingInAGroup = meta.story({
  args: { entries: [pageIn(FULL_BODY, "Full body two")] },
  beforeEach: WAITING_GROUPS,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "All routines" })).toBeNull();
  },
});
// The routine is what the user came for: it opens without its groups.
export const FailedOnARoutine = meta.story({
  args: { entries: [`${ROUTINES_PATH}/${pageIn(FULL_BODY, "Full body two").split("/").at(-1)}`] },
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST_GROUPS, () => failure("internal", 500)));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Full body two");
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});
