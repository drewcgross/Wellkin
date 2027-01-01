import { delay, http } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { failure } from "../exercises-page.fixtures.tsx";
import {
  DESKTOP,
  FRAME,
  fromResults,
  LIST,
  opened,
  pageOf,
  PHONE,
  SMALL_PHONE,
  RoutedRoutines,
  routinesApi,
  type Canvas,
} from "./routines-page.fixtures.tsx";
import { WELLKIN_ROUTINES } from "./wellkin-routines.fixtures.ts";
import { listOf, rows } from "./routine-filters.fixtures.tsx";

const meta = preview.meta({
  title: "Training/Routines",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

// Every routine under its heading, in the headings' order, the user's unfinished ones last.
export const List = meta.story({
  parameters: { board: "43-main" },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(canvas.getByRole("link", { name: "Routines" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(list.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Made to go together",
      "Full body",
      "Upper body",
      "Lower body",
      "Core and hips",
      "Cardio",
      "Mobility",
      "Mixed activities",
      "Required details missing",
    ]);
    const unfinished = list.getByRole("link", { name: "Hill sprints" }).closest("li");
    await expect(unfinished).toHaveTextContent("Yours · Required details missing");
    await expect(
      list.getByRole("link", { name: "Row, lift and run" }).closest("li"),
    ).toHaveTextContent("Cardio and strength");
  },
});

export const PhoneList = meta.story({
  globals: PHONE,
  parameters: { board: "44-phone" },
  play: async ({ canvas }) => {
    await expect((await listOf(canvas)).getByRole("status")).toBeVisible();
  },
});

// Beside the app's rail on the smallest phone, a count that doesn't fit goes above New routine.
export const SmallPhoneNarrowed = meta.story({
  args: { entries: ["/training/routines?work=chest"] },
  globals: SMALL_PHONE,
  decorators: [
    (Story) => (
      <div className="pl-24">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    const clear = await list.findByRole("button", { name: "Clear filters" });
    const count = list.getByText(/^9 routines · /);
    const make = list.getByRole("link", { name: "New routine" });
    await expect(make.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      count.getBoundingClientRect().bottom,
    );
    await expect(make.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      clear.getBoundingClientRect().bottom,
    );
  },
});

// A search and Yours narrow the list together; under Yours no row says it is the user's.
export const Narrowed = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox"), "body");
    await userEvent.click(list.getByRole("button", { name: "Yours" }));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("2 routines"));
    await expect(rows(list)).toEqual(["Upper body superset", "Full body, spring"]);
    await expect(list.getAllByRole("listitem")[0]).not.toHaveTextContent("Yours");
  },
});

export const NoMatches = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox"), "zumba");
    await expect(await list.findByText("No matching routines.")).toBeVisible();
  },
});

// Clear puts back every routine: it ends Yours as well as the search.
export const NoMatchesCleared = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Yours" }));
    await userEvent.type(list.getByRole("searchbox"), "easy run");
    await list.findByText("No matching routines.");
    await userEvent.click(list.getByRole("button", { name: "Clear search and filters" }));
    await waitFor(() => expect(list.getByRole("searchbox")).toHaveValue(""));
    await expect(list.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    await expect(list.getByRole("link", { name: "Easy run" })).toBeVisible();
  },
});

export const NoneYours = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(WELLKIN_ROUTINES));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Yours" }));
    await expect(await list.findByText("You haven't made a routine yet.")).toBeVisible();
  },
});

// Opened from a search, previous and next follow what it found, and the way back finds the list
// as it was, on the routine last opened.
export const ThroughResults = meta.story({
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.type(list.getByRole("searchbox"), "core");
    await waitFor(() => expect(rows(list)).toHaveLength(4));
    const [first = "", second = "", third = ""] = rows(list);
    await userEvent.click(list.getByRole("link", { name: first }));
    await expect(await opened(canvas, first)).toHaveFocus();
    await expect(canvas.getByText("1 of 4")).toBeVisible();
    const next = canvas.getByRole("button", { name: "Next routine" });
    await userEvent.click(next);
    await opened(canvas, second);
    await expect(next).toHaveFocus();
    await userEvent.click(next);
    await opened(canvas, third);
    await userEvent.click(canvas.getByRole("button", { name: "Previous routine" }));
    await opened(canvas, second);
    await expect(canvas.getByText("2 of 4")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    const back = await listOf(canvas);
    await expect(back.getByRole("searchbox")).toHaveValue("core");
    await expect(rows(back)).toHaveLength(4);
    await expect(back.getByRole("link", { name: second })).toHaveFocus();
  },
});

// The first and last results have nowhere further to go, but keep the keyboard's place.
export const LastResult = meta.story({
  args: { entries: [fromResults("Easy run", ["First runs", "Easy run"])] },
  play: async ({ canvas }) => {
    await opened(canvas, "Easy run");
    const next = canvas.getByRole("button", { name: "Next routine" });
    await expect(next).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(next);
    await expect(await opened(canvas, "Easy run")).toBeVisible();
  },
});

// Opened by a link of its own, there are no results to go through.
export const OpenedDirectly = meta.story({
  args: { entries: [pageOf("Easy run")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Easy run");
    await expect(canvas.queryByRole("button", { name: "Next routine" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});

const showsNoRoutines = async ({ canvas }: { canvas: Canvas }) => {
  await expect(await canvas.findByRole("heading", { name: "No routines yet" })).toBeVisible();
};
export const NoRoutines = meta.story({
  parameters: { board: "52-no-routines" },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([]));
  },
  play: showsNoRoutines,
});
export const PhoneNoRoutines = meta.story({
  ...NoRoutines.input,
  globals: PHONE,
  parameters: { board: "58-phone-no-routines" },
});

export const Loading = meta.story({
  parameters: { board: "53-loading" },
  beforeEach: ({ msw }) => {
    msw.use(http.post(LIST, () => delay("infinite")));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status")).toBeVisible();
  },
});
export const PhoneLoading = meta.story({
  ...Loading.input,
  globals: PHONE,
  parameters: { board: "59-phone-loading" },
});

let isDown = true;
export const Failed = meta.story({
  parameters: { board: "54-failed" },
  beforeEach: ({ msw }) => {
    isDown = true;
    msw.use(http.post(LIST, () => (isDown ? failure("internal", 500) : undefined)));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeVisible();
  },
});
export const FailedThenRetried = meta.story({
  ...Failed.input,
  parameters: {},
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole("button", { name: "Try again" });
    isDown = false;
    await userEvent.click(retry);
    await expect(await canvas.findByRole("link", { name: "Easy run" })).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});
export const PhoneFailed = meta.story({
  ...Failed.input,
  globals: PHONE,
  parameters: { board: "60-phone-failed" },
});

// Another user's routine and one that never was read alike: the server answers both not found.
export const Missing = meta.story({
  args: { entries: ["/training/routines/01963d40-0000-7000-8009-000000000001"] },
  parameters: { board: "55-missing" },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { name: "This routine isn't available" }),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "See all routines" })).toBeVisible();
  },
});
export const PhoneMissing = meta.story({
  ...Missing.input,
  globals: PHONE,
  parameters: { board: "61-phone-missing" },
});
