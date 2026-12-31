import { delay, http } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import { z } from "zod";
import preview from "../../../../../.storybook/preview.tsx";
import { ROUTINE_NAME_MAX } from "../../routine/routine-document.ts";
import { failure } from "../exercises-page.fixtures.tsx";
import { routinePath, ROUTINES_PATH } from "../paths.ts";
import { listOf, rows } from "./routine-filters.fixtures.tsx";
import {
  changed,
  COPY,
  DESKTOP,
  FRAME,
  fromList,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  ROUTINES,
  routineNamed,
  routinesApi,
  type StoryRouter,
  WITH_RETIRED,
  type Canvas,
  SMALL_PHONE,
} from "./routines-page.fixtures.tsx";
import {
  body,
  button,
  copyFrom,
  expectFocusOn,
  failingOnce,
  losingReplies,
  retireFrom,
} from "./routine-actions.fixtures.ts";

// Making a copy of a routine.

let router: StoryRouter;
const keepRouter = (made: StoryRouter) => {
  router = made;
};

const WELLKINS = "Upper body strength";
const COPY_OF_IT = "Upper body strength (copy)";
const MINE = "Pull day with notes";
const COPIED = "Copied to your routines. Changing it won't change the original.";

const meta = preview.meta({
  title: "Training/Routines/Copy",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(WITH_RETIRED));
  },
});

// The copy opens at once, says so, and stands after its source in the results.
export const Copied = meta.story({
  parameters: { board: "34-copied" },
  args: { entries: [fromList(WELLKINS)] },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    await expect(canvas.getByText(COPIED).closest("[role=status]")).toBeVisible();
    await expect(canvas.getByText("12 of 27")).toBeVisible();
    await expect(button(canvas, `Favourite ${COPY_OF_IT}`)).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(canvas.queryByRole("button", { name: /^Remove Gym/ })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Edit" })).toBeVisible();
    await expect(button(canvas, "More actions")).toBeVisible();
    await expectFocusOn(canvas, COPY_OF_IT);
  },
});
export const PhoneCopied = meta.story({
  ...Copied.input,
  parameters: { board: "38-phone-copied" },
  globals: PHONE,
});
export const SmallPhoneCopied = meta.story({
  ...Copied.input,
  parameters: {},
  globals: SMALL_PHONE,
});

// Said once: Dismiss takes it away and keeps the keyboard's place, and so does leaving.
export const CopiedDismissed = meta.story({
  args: { entries: [fromList(WELLKINS)] },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    button(canvas, "Dismiss").focus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.queryByText(COPIED)).toBeNull();
    await expectFocusOn(canvas, COPY_OF_IT);
  },
});
export const CopiedThenLeft = meta.story({
  args: { entries: [fromList(WELLKINS)] },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    await userEvent.click(button(canvas, "Previous routine"));
    await opened(canvas, WELLKINS);
    await expect(canvas.queryByText(COPIED)).toBeNull();
    await userEvent.click(button(canvas, "Next routine"));
    await opened(canvas, COPY_OF_IT);
    await expect(canvas.queryByText(COPIED)).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    await expect(rows(await listOf(canvas))).toContain(COPY_OF_IT);
  },
});

// Results the copy isn't in, such as the favourites, don't gain it: it has no place among them.
export const CopiedFromFavourites = meta.story({
  args: { entries: [fromList("Full body one", ROUTINES, "?show=favourites")] },
  play: async ({ canvas }) => {
    await copyFrom(canvas, "Full body one");
    await opened(canvas, "Full body one (copy)");
    await expect(canvas.queryByRole("button", { name: "Next routine" })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    await expect(rows(await listOf(canvas))).not.toContain("Full body one (copy)");
  },
});

const LONG = "Every other Thursday with the whole team, ".repeat(3).slice(0, ROUTINE_NAME_MAX - 1);
const LONG_ROUTINE = changed(routineNamed(MINE), { name: `${LONG}x` });
// The user's own copies too, and a name as long as names get still leaves room to say "copy".
export const OwnWithLongName = meta.story({
  args: { entries: [pageOf(MINE)] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([LONG_ROUTINE]));
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, LONG_ROUTINE.full.name);
    const heading = await canvas.findByRole("heading", { level: 2, name: / \(copy\)$/ });
    await expect(heading).toHaveTextContent(
      "Every other Thursday with the whole team, Every other Thursday with the whole team, Every (copy)",
    );
  },
});

const copies: unknown[] = [];
// The button says it is working and does nothing more until the copy opens.
export const Copying = meta.story({
  parameters: { board: "67-states" },
  args: { entries: [pageOf(WELLKINS)] },
  beforeEach: ({ msw }) => {
    copies.length = 0;
    msw.use(
      http.post(COPY, async ({ request }) => {
        copies.push(await request.json());
        await delay("infinite");
      }),
    );
  },
  play: async ({ canvas }) => {
    await opened(canvas, WELLKINS);
    await userEvent.dblClick(button(canvas, "Make a copy"));
    const busy = await canvas.findByRole("button", { name: "Copying…" });
    await expect(busy).toHaveAttribute("aria-disabled", "true");
    await waitFor(() => expect(copies).toHaveLength(1));
    await userEvent.click(busy);
    await expect(copies).toHaveLength(1);
  },
});

const failingCopy = failingOnce(COPY, "internal");
export const CopyFails = meta.story({
  parameters: { board: "67-states" },
  args: { entries: [pageOf(WELLKINS)] },
  beforeEach: ({ msw }) => {
    failingCopy.sent.length = 0;
    msw.use(failingCopy.handler);
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await expect(await body().findByText("Couldn't copy this routine. Try again.")).toBeVisible();
    await expect(canvas.getByRole("heading", { level: 2, name: WELLKINS })).toBeVisible();
    await expect(button(canvas, "Make a copy")).toHaveAttribute("aria-disabled", "false");
  },
});
// The same copy again, so one that was made though its reply was lost isn't made twice.
export const CopyFailsThenRetries = meta.story({
  ...CopyFails.input,
  parameters: {},
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await userEvent.click(await body().findByRole("button", { name: "Retry" }));
    await opened(canvas, COPY_OF_IT);
    await expect(failingCopy.sent).toHaveLength(2);
    await expect(failingCopy.sent[1]).toEqual(failingCopy.sent[0]);
    await expectFocusOn(canvas, COPY_OF_IT);
  },
});

const FAILED = "Couldn't copy this routine. Try again.";
const copiesListed = async (canvas: Canvas) => {
  await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
  const list = await listOf(canvas);
  // Loaded since the copy was made: one more than the 26 there were.
  await list.findByText("27 routines");
  return rows(list).filter((name: string | null) => name === COPY_OF_IT);
};
let lost: ReturnType<typeof losingReplies>;
const loseReply = (how?: Parameters<typeof losingReplies>[2]) => {
  const api = routinesApi(WITH_RETIRED);
  lost = losingReplies(COPY, api, how);
  return [lost.handler, ...api];
};
// Made, though its reply was lost: pressing again opens that one, and the error goes with it.
export const CopyReplyLost = meta.story({
  args: { entries: [fromList(WELLKINS)] },
  beforeEach: ({ msw }) => {
    msw.use(...loseReply());
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await body().findByText(FAILED);
    await userEvent.click(button(canvas, "Make a copy"));
    await opened(canvas, COPY_OF_IT);
    await expect(lost.sent).toHaveLength(2);
    await expect(lost.sent[1]).toEqual(lost.sent[0]);
    await waitFor(() => expect(body().queryByText(FAILED)).toBeNull());
    await expect(await copiesListed(canvas)).toHaveLength(1);
    // That one is done: asked for afresh, another is made.
    await userEvent.click((await listOf(canvas)).getByRole("link", { name: WELLKINS }));
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    await expect(lost.sent).toHaveLength(3);
    await expect(lost.sent[2]).not.toEqual(lost.sent[0]);
  },
});
// The same after going elsewhere and coming back.
export const CopyReplyLostThenLeft = meta.story({
  ...CopyReplyLost.input,
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await body().findByText(FAILED);
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    await userEvent.click((await listOf(canvas)).getByRole("link", { name: WELLKINS }));
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    await expect(lost.sent[1]).toEqual(lost.sent[0]);
    await expect(await copiesListed(canvas)).toHaveLength(1);
  },
});
// Changed since that copy was made, the routine still isn't copied twice: the copy opens.
export const CopiedBeforeChange = meta.story({
  args: { entries: [fromList(WELLKINS)] },
  beforeEach: ({ msw }) => {
    msw.use(...loseReply({ answer: () => failure("conflict", 409) }));
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await body().findByText(FAILED);
    await userEvent.click(button(canvas, "Make a copy"));
    await opened(canvas, COPY_OF_IT);
    // Said once, on the page, and not as if it had just been made.
    await expect(
      await body().findAllByText(
        "This routine was already copied. Changes made to it since aren't in the copy.",
      ),
    ).toHaveLength(1);
    await expect(canvas.queryByText(COPIED)).toBeNull();
    await expect(await copiesListed(canvas)).toHaveLength(1);
  },
});
const sentCopy = z.object({ id: z.string() });
// One found and retired meanwhile isn't what is asked for now, so another is made.
export const EarlierCopyRetired = meta.story({
  ...CopyReplyLost.input,
  args: { entries: [fromList(WELLKINS)], onRouter: keepRouter },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await body().findByText(FAILED);
    void router.navigate(routinePath(sentCopy.parse(lost.sent[0]).id));
    await retireFrom(canvas, COPY_OF_IT);
    await waitFor(() => expect(button(canvas, "Restore")).toBeVisible());
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    await userEvent.click((await listOf(canvas)).getByRole("link", { name: WELLKINS }));
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    await expect(await canvas.findByText(COPIED)).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Restore" })).toBeNull();
    await expect(new Set(lost.sent.map((sent) => sentCopy.parse(sent).id)).size).toBe(2);
  },
});
// That other one's reply lost too, it is still the one asked for next.
export const EarlierCopyRetiredTwiceLost = meta.story({
  ...EarlierCopyRetired.input,
  beforeEach: ({ msw }) => {
    msw.use(...loseReply({ lost: [1, 3] }));
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await body().findByText(FAILED);
    void router.navigate(routinePath(sentCopy.parse(lost.sent[0]).id));
    await retireFrom(canvas, COPY_OF_IT);
    await waitFor(() => expect(button(canvas, "Restore")).toBeVisible());
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    await userEvent.click((await listOf(canvas)).getByRole("link", { name: WELLKINS }));
    await copyFrom(canvas, WELLKINS);
    await waitFor(() => expect(lost.sent).toHaveLength(3));
    await userEvent.click(await canvas.findByRole("button", { name: "Make a copy" }));
    await opened(canvas, COPY_OF_IT);
    const [first, again, other, last] = lost.sent.map((sent) => sentCopy.parse(sent).id);
    await expect(again).toBe(first);
    await expect(other).not.toBe(first);
    await expect(last).toBe(other);
    await expect(lost.sent).toHaveLength(4);
  },
});
// An error's Retry is worth nothing once the button did its work, even while it fades.
export const OldCopyRetry = meta.story({
  ...CopyFails.input,
  parameters: {},
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    const retry = await body().findByRole("button", { name: "Retry" });
    await userEvent.click(button(canvas, "Make a copy"));
    retry.click();
    await opened(canvas, COPY_OF_IT);
    retry.click();
    await waitFor(() => expect(body().queryByText(FAILED)).toBeNull());
    await expect(failingCopy.sent).toHaveLength(2);
  },
});

const tooMany = failingOnce(COPY, "rule_violation");
export const CopyTooMany = meta.story({
  args: { entries: [pageOf(WELLKINS)] },
  beforeEach: ({ msw }) => {
    tooMany.sent.length = 0;
    msw.use(tooMany.handler);
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await expect(
      await body().findByText(
        "You have as many routines as Wellkin can keep, so this one wasn't copied.",
      ),
    ).toBeVisible();
    await expect(body().queryByRole("button", { name: "Retry" })).toBeNull();
  },
});

let release: () => void;
// Whoever went on to another routine stays there, and is told the copy was made.
export const LeftWhileCopying = meta.story({
  args: { entries: [fromList(WELLKINS)] },
  beforeEach: ({ msw }) => {
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    msw.use(
      http.post(COPY, async () => {
        await released;
        return undefined;
      }),
    );
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await userEvent.click(button(canvas, "Next routine"));
    await opened(canvas, "Upper body superset");
    release();
    await expect(await body().findByText(COPIED)).toBeVisible();
    await expect(
      canvas.getByRole("heading", { level: 2, name: "Upper body superset" }),
    ).toBeVisible();
  },
});

// One without steps has nothing to copy.
export const NothingToCopy = meta.story({
  parameters: { board: "15-new-routine" },
  args: { entries: [fromList("Tuesday routine")] },
  play: async ({ canvas }) => {
    await opened(canvas, "Tuesday routine");
    await expect(canvas.queryByRole("button", { name: "Make a copy" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Edit" })).toBeVisible();
    await expect(button(canvas, "More actions")).toBeVisible();
  },
});

// Back from a copy is the routine it was made from.
export const BackFromCopy = meta.story({
  args: {
    entries: [ROUTINES_PATH, pageOf(WELLKINS)],
    onRouter: keepRouter,
  },
  play: async ({ canvas }) => {
    await copyFrom(canvas, WELLKINS);
    await opened(canvas, COPY_OF_IT);
    await router.navigate(-1);
    await opened(canvas, WELLKINS);
    await expect(canvas.queryByText(COPIED)).toBeNull();
  },
});
